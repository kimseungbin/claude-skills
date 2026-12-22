/**
 * @file Mechanical checks for the instruction-review skill: per-line age and length from git blame,
 * section churn, how many past sessions used each section, multi-sentence lines, markup that carries
 * nothing for the model, stale-prone wording, reference drift, missing paths and symbols, missing npm
 * scripts and size limits.
 *
 * Usage (repo root):
 *   node <skill dir>/scripts/analyze.ts [file=CLAUDE.md] --out <report.json>
 *   node <skill dir>/scripts/analyze.ts [file] --strip <proposed.md>
 *   node <skill dir>/scripts/analyze.ts --transcripts <user-messages.txt>
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { parseArgs } from 'node:util'

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: { out: { type: 'string' }, strip: { type: 'string' }, transcripts: { type: 'string' } },
})

// eslint-disable-next-line sonarjs/no-os-command-from-path -- a local review tool; git comes from the developer's PATH
const git = (...args: string[]): string => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 })
const DAY = 86_400
const now = Math.floor(Date.now() / 1000)

if (values.transcripts) {
	extractTranscripts(values.transcripts)
	process.exit(0)
}

const file = positionals[0] ?? 'CLAUDE.md'
const text = fs.readFileSync(file, 'utf8')
const lines = text.split('\n')

if (values.strip) {
	stripMarkup(values.strip)
	process.exit(0)
}

// Code fences are excluded from prose checks: what is inside them is copied literally.
const inFence: boolean[] = []
{
	let fence = false
	for (const l of lines) {
		if (l.startsWith('```')) {
			inFence.push(true)
			fence = !fence
		} else inFence.push(fence)
	}
}
const prose = (i: number): boolean => !inFence[i] && lines[i].trim() !== '' && !lines[i].startsWith('|')
const withoutCode = (s: string): string => s.replace(/`[^`]*`/g, '``')

function blame() {
	const out: { age: number; time: number; sha: string; len: number }[] = []
	let sha = ''
	let time = 0
	// Whole-file reformat commits (the sentence-per-line reflow) are listed there so a line keeps the date of its wording.
	const ignore = fs.existsSync('.git-blame-ignore-revs') ? ['--ignore-revs-file', '.git-blame-ignore-revs'] : []
	for (const l of git('blame', '--line-porcelain', ...ignore, '--', file).split('\n')) {
		if (/^[0-9a-f]{40} /.test(l)) sha = l.slice(0, 9)
		else if (l.startsWith('author-time ')) time = Number(l.slice(12))
		else if (l.startsWith('\t')) {
			const s = l.slice(1)
			out.push({ age: Math.floor((now - time) / DAY), time, sha, len: [...s].length })
		}
	}
	return out
}

function sections() {
	const heads = lines.flatMap((l, i) => (/^#{1,4} /.test(l) && !inFence[i] ? [{ start: i + 1, title: l }] : []))
	return heads.map((h, k) => {
		const end = (heads[k + 1]?.start ?? lines.length + 1) - 1
		const chars = lines.slice(h.start - 1, end).join('\n').length
		// git log -L follows the range through history; distinct commits ≈ how often the section was rewritten.
		const log = git('log', '--format=%h', '-s', `-L${h.start},${end}:${file}`)
		const commits = new Set(log.split('\n').filter(s => /^[0-9a-f]{7,}$/.test(s))).size
		return { ...h, end, chars, commits }
	})
}

function multiSentence() {
	return lines.flatMap((l, i) => {
		if (!prose(i)) return []
		const n = withoutCode(l)
			.replace(/^\s*(?:[-*+]|\d+\.) /, '')
			.split(/(?<![eE]\.g|[iI]\.e|etc|vs)[.!?](?:\*\*)? (?=[A-Z`[*])/).length
		return n > 1 ? [{ line: i + 1, sentences: n }] : []
	})
}

function markup() {
	const bold: { line: number; kind: 'label' | 'inline'; text: string }[] = []
	const italic: number[] = []
	const emphasis: { line: number; word: string }[] = []
	const linkEchoesTarget: number[] = []
	const wikiLinks: number[] = []
	lines.forEach((l, i) => {
		if (!prose(i)) return
		const s = withoutCode(l)
		for (const m of s.matchAll(/\*\*([^*]+)\*\*/g)) {
			const lead = /^\s*(?:[-*+] |\d+\. |> )?$/.test(s.slice(0, m.index))
			bold.push({ line: i + 1, kind: lead ? 'label' : 'inline', text: m[1] })
		}
		if (/(?<![*\w])[*_][^*_\s][^*_]*[*_](?![*\w])/.test(s.replace(/\*\*[^*]+\*\*/g, ''))) italic.push(i + 1)
		for (const m of s.matchAll(/\b(MUST|NEVER|ALWAYS|IMPORTANT|CRITICAL|NOT|DO NOT|ONLY)\b/g))
			emphasis.push({ line: i + 1, word: m[1] })
		// eslint-disable-next-line sonarjs/slow-regex -- runs on one line of a repo file
		if (/\[`?([^\]`]+)`?\]\(\1\)/.test(l)) linkEchoesTarget.push(i + 1)
		if (l.includes('[[') && l.includes(']]')) wikiLinks.push(i + 1)
	})
	return { bold, italic, emphasis, linkEchoesTarget, wikiLinks }
}

function transitional() {
	const re = /\b(now|no longer|still|currently|for now|until|legacy|temporar\w*|soon|recently|new(?:ly)?|old)\b/gi
	return lines.flatMap((l, i) =>
		prose(i) ? [...withoutCode(l).matchAll(re)].map(m => ({ line: i + 1, word: m[1].toLowerCase() })) : [],
	)
}

function references(ages: ReturnType<typeof blame>) {
	const tracked = new Set(git('ls-files').split('\n'))
	const lastChange = new Map<string, number>()
	const missing: { line: number; path: string }[] = []
	const drift: { line: number; path: string; days: number }[] = []
	lines.forEach((l, i) => {
		const linked = [...l.matchAll(/\]\(([^)#\s]+)\)/g)].map(m => m[1])
		const quoted = [...l.matchAll(/`([^`\s]+)`/g)]
			.map(m => m[1])
			// A bare extension (`.ts`) or a URL route (`/styleguide`) is not a file.
			.filter(t => !/^\.\w+$/.test(t) && !t.startsWith('/'))
			.filter(t => t.includes('/') || /\.(ts|md|json|sh|tf|mjs|ya?ml)$/.test(t))
		for (const raw of [...linked, ...quoted]) {
			const p = raw.replace(/^\.\//, '')
			// npm package names (@scope/name) and bare hostnames (docs.aws.amazon.com/…) look like paths but aren't.
			if (/^(https?:|mailto:|<|@|~)/.test(p) || /[*{}<>]/.test(p) || /^\w[\w-]*(\.[\w-]+)+\//.test(p)) continue
			const isDir = p.endsWith('/') || [...tracked].some(t => t.startsWith(p + '/'))
			if (!tracked.has(p) && !isDir && !fs.existsSync(p)) {
				// A partial path (`cur-bucket.ts`, `constructs/index.ts`) is resolved anywhere in the tree before it counts as missing.
				if ([...tracked].some(t => t.endsWith('/' + p))) continue
				missing.push({ line: i + 1, path: p })
				continue
			}
			if (isDir) continue
			if (!lastChange.has(p)) lastChange.set(p, Number(git('log', '-1', '--format=%at', '--', p).trim() || 0))
			const days = Math.round((lastChange.get(p)! - ages[i].time) / DAY)
			if (days > 30) drift.push({ line: i + 1, path: p, days })
		}
	})
	return { missing, drift }
}

function symbols() {
	const seen = new Map<string, boolean>()
	const out: { line: number; symbol: string }[] = []
	lines.forEach((l, i) => {
		if (inFence[i]) return
		for (const m of l.matchAll(/`([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)?)(?:\(\))?`/g)) {
			const sym = m[1]
			// Only identifier-shaped tokens: camelCase, PascalCase with an inner capital, or snake_case.
			if (!/[a-z][A-Z]|^[A-Z][a-z]+[A-Z]|_/.test(sym)) continue
			if (!seen.has(sym)) {
				let hit: boolean
				try {
					hit = git('grep', '-l', '-F', '-I', sym, '--', '.', ':!*.md').trim() !== ''
				} catch {
					hit = false
				}
				seen.set(sym, hit)
			}
			if (!seen.get(sym)) out.push({ line: i + 1, symbol: sym })
		}
	})
	if (!fs.existsSync('package.json')) return { notInCode: out, npmScriptsMissing: null }
	const scripts = Object.keys(JSON.parse(fs.readFileSync('package.json', 'utf8')).scripts ?? {})
	const npm = lines.flatMap((l, i) =>
		[...l.matchAll(/npm run ([\w:-]+)(?! *-w)/g)]
			.filter(m => !scripts.includes(m[1]) && !/-w\b/.test(l))
			.map(m => ({ line: i + 1, script: m[1] })),
	)
	return { notInCode: out, npmScriptsMissing: npm }
}

function stripMarkup(outPath: string) {
	// Bold and italics tell the model nothing a plain sentence doesn't; a link whose text is its own target
	// is the path twice. Code spans, headings, lists and links to other targets carry meaning and stay.
	let fence = false
	const out = lines.map(l => {
		if (l.startsWith('```')) fence = !fence
		if (fence || l.startsWith('```')) return l
		return (
			l
				.split(/(`[^`]*`)/)
				.map((part, k) => {
					if (k % 2) return part
					return (
						part
							// A bold span can wrap a code span, which puts its two markers in different parts, so drop each
							// marker on its own; outside code `**` is never anything but emphasis.
							.replaceAll('**', '')
							.replace(/(?<![*\w])\*([^*\s][^*]*)\*(?![*\w])/g, '$1')
							.replace(/(?<!\w)_([^_\s][^_]*)_(?!\w)/g, '$1')
					)
				})
				.join('')
				// eslint-disable-next-line sonarjs/slow-regex -- runs on one line of a repo file
				.replace(/\[(`?)([^\]`]+)\1\]\(\2\)/g, '`$2`')
		)
	})
	fs.writeFileSync(outPath, out.join('\n'))
	const bare = (s: string) => s.replace(/\]\([^)]*\)/g, ']').replace(/[*_`[\]()\s]/g, '')
	const same = bare(text) === bare(out.join('\n'))
	const changed = out.filter((l, i) => l !== lines[i]).length
	console.log(`strip: ${changed} lines changed; text identical apart from markup: ${same}`)
}

/** This repo's session transcripts on this machine, worktree sessions included. */
function sessionFiles(): { dirs: string[]; files: string[] } {
	const slug = process.cwd().replace(/[/.]/g, '-')
	const root = path.join(os.homedir(), '.claude', 'projects')
	// A worktree session runs in .claude/worktrees/<name>, so its transcripts sit under the slug plus that suffix.
	const dirs = fs.existsSync(root) ? fs.readdirSync(root).filter(d => d === slug || d.startsWith(slug + '-')) : []
	const files = dirs.flatMap(d =>
		fs
			.readdirSync(path.join(root, d))
			.filter(f => f.endsWith('.jsonl'))
			.map(f => path.join(root, d, f)),
	)
	return { dirs, files }
}

function extractTranscripts(outPath: string) {
	const { dirs, files } = sessionFiles()
	const msgs: string[] = []
	for (const file of files) {
		const f = path.basename(file)
		for (const raw of fs.readFileSync(file, 'utf8').split('\n')) {
			if (!raw.includes('"type":"user"')) continue
			let e: { type?: string; timestamp?: string; message?: { content?: unknown } }
			try {
				e = JSON.parse(raw)
			} catch {
				continue
			}
			const c = e.message?.content
			// Typed messages are plain strings; tool results and hook output arrive as content arrays.
			if (e.type !== 'user' || typeof c !== 'string' || c.startsWith('<') || c.length < 8) continue
			msgs.push(`[${e.timestamp?.slice(0, 10) ?? '?'} ${f.slice(0, 8)}] ${c.replace(/\s+/g, ' ').slice(0, 600)}`)
		}
	}
	fs.writeFileSync(outPath, msgs.sort().join('\n'))
	console.log(
		`transcripts: ${msgs.length} typed user messages from ${files.length} sessions in ${dirs.length} project dirs → ${outPath}`,
	)
}

/**
 * How often past sessions acted on each section: a section's keywords are its code spans and the first
 * words of its fenced commands, matched against the text of every tool call (Bash commands, file paths,
 * MCP tool names). A section that sounds important but no session's tool calls touch is the candidate
 * to move to a skill or doc that loads on demand.
 */
function usage(secs: ReturnType<typeof sections>) {
	const { files } = sessionFiles()
	const calls: string[][] = files.map(file => {
		const out: string[] = []
		for (const raw of fs.readFileSync(file, 'utf8').split('\n')) {
			if (!raw.includes('"tool_use"')) continue
			let e: { message?: { content?: unknown } }
			try {
				e = JSON.parse(raw)
			} catch {
				continue
			}
			const content = Array.isArray(e.message?.content) ? e.message.content : []
			for (const c of content as { type?: string; name?: string; input?: unknown }[])
				if (c.type === 'tool_use') out.push(`${c.name} ${JSON.stringify(c.input).slice(0, 4000)}`)
		}
		return out
	})
	// A keyword counts only as a whole token: `-target` inside `--target` is not a hit.
	// A trailing `*` (`costs_*`) is a name prefix, as in MCP tool names (`mcp__<server>__costs_account`).
	const contains = (c: string, kw: string): boolean => {
		const prefix = kw.endsWith('*')
		const k = prefix ? kw.slice(0, -1) : kw
		for (let i = c.indexOf(k); i !== -1; i = c.indexOf(k, i + 1)) {
			const before = c[i - 1] ?? ' '
			const after = c[i + k.length] ?? ' '
			if (!(prefix ? /[A-Za-z0-9-]/ : /[\w-]/).test(before) && (prefix || !/[\w-]/.test(after))) return true
		}
		return false
	}
	const sessionsHit = new Map<string, number>()
	const hits = (kw: string) => {
		if (!sessionsHit.has(kw)) sessionsHit.set(kw, calls.filter(cs => cs.some(c => contains(c, kw))).length)
		return sessionsHit.get(kw)!
	}
	const perSection = secs.map(sec => {
		const body = lines.slice(sec.start, sec.end)
		const spans = body.flatMap((l, i) =>
			inFence[sec.start + i]
				? [l.trim().split(/\s+/).slice(0, 3).join(' ')]
				: [...l.matchAll(/`([^`]+)`/g)].map(m => m[1].split(/\s+/).slice(0, 3).join(' ')),
		)
		return [...new Set(spans)].filter(k => k.length >= 6 && /[\s/._:-]/.test(k) && !k.startsWith('#'))
	})
	const owners = new Map<string, number>()
	for (const ks of perSection) for (const k of ks) owners.set(k, (owners.get(k) ?? 0) + 1)
	return secs.map((sec, i) => {
		// A keyword in two sections, or in more than half the sessions (`CLAUDE.md`, `main`), can't say which
		// section a session used. A section left with none is prose-only: usage can't be measured, not zero.
		const keywords = perSection[i].filter(k => owners.get(k) === 1 && hits(k) <= files.length / 2)
		if (keywords.length === 0)
			return { title: sec.title, chars: sec.chars, sessions: null, of: files.length, top: [] }
		const usesSection = (c: string) => keywords.some(k => contains(c, k))
		const used = calls.filter(cs => cs.some(usesSection)).length
		const top = keywords
			.map(k => [k, hits(k)] as const)
			.filter(([, n]) => n > 0)
			.sort((a, b) => b[1] - a[1])
			.slice(0, 3)
		return { title: sec.title, chars: sec.chars, sessions: used, of: files.length, top }
	})
}

function ageBucket(age: number): string {
	if (age < 30) return '<1m'
	if (age < 90) return '1-3m'
	return age < 180 ? '3-6m' : '>6m'
}

const list = <T>(items: T[], fmt: (x: T) => string): string => items.map(fmt).join(', ') || 'none'

const ages = blame()
const secs = sections()
const report = {
	file,
	size: { lines: lines.length, chars: text.length, limitChars: 40_000, targetLines: 200 },
	lineMap: ages.map(a => [a.age, a.len]),
	ageBuckets: ages.reduce<Record<string, number>>((b, a) => {
		const k = ageBucket(a.age)
		b[k] = (b[k] ?? 0) + 1
		return b
	}, {}),
	sections: secs,
	usage: usage(secs),
	multiSentence: multiSentence(),
	markup: markup(),
	transitional: transitional(),
	references: references(ages),
	symbols: symbols(),
}

const outPath = values.out ?? path.join(os.tmpdir(), 'instruction-review.json')
fs.writeFileSync(outPath, JSON.stringify(report))
const m = report.markup
console.log(
	[
		`${file}: ${report.size.lines} lines, ${report.size.chars} chars (limit 40000, target 200 lines)`,
		`ages: ${JSON.stringify(report.ageBuckets)}`,
		`multi-sentence lines: ${report.multiSentence.length}`,
		`bold: ${m.bold.filter(b => b.kind === 'label').length} labels, ${m.bold.filter(b => b.kind === 'inline').length} inline; italic lines: ${m.italic.length}; emphasis words: ${m.emphasis.length}; link text = target: ${m.linkEchoesTarget.length}; wiki links: ${m.wikiLinks.length}`,
		`transitional words: ${report.transitional.length}`,
		'missing paths: ' + list(report.references.missing, r => `L${r.line} ${r.path}`),
		`drift (file changed >30d after the line): ${report.references.drift.length}`,
		'symbols not in code: ' + list(report.symbols.notInCode, s => `L${s.line} ${s.symbol}`),
		'npm scripts missing: ' +
			(report.symbols.npmScriptsMissing
				? list(report.symbols.npmScriptsMissing, s => `L${s.line} ${s.script}`)
				: 'not checked (no package.json)'),
		'most-rewritten sections: ' +
			[...report.sections]
				.sort((a, b) => b.commits - a.commits)
				.slice(0, 5)
				.map(s => `${s.title.replace(/^#+ /, '')} (${s.commits})`)
				.join('; '),
		'least used per character (sessions of ' +
			(report.usage[0]?.of ?? 0) +
			'): ' +
			[...report.usage]
				.filter(u => u.chars > 300 && u.sessions !== null)
				.sort((a, b) => (a.sessions ?? 0) / a.chars - (b.sessions ?? 0) / b.chars)
				.slice(0, 8)
				.map(u => `${u.title.replace(/^#+ /, '')} (${u.sessions}, ${u.chars}c)`)
				.join('; '),
		`report → ${outPath}`,
	].join('\n'),
)
