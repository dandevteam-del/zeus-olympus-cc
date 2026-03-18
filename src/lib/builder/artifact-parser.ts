/**
 * Streaming artifact parser — inspired by Chef/Bolt pattern.
 * Parses <boltArtifact> and <boltAction> XML tags from LLM streaming responses
 * into structured file operations.
 */

// ─── Types ──────────────────────────────────────────────────────────────────

export interface FileAction {
  type: 'file'
  filePath: string
  content: string
}

export type BoltAction = FileAction

export interface ArtifactData {
  id: string
  title: string
  type: string
}

export interface ArtifactCallbackData extends ArtifactData {
  partId: string
}

export interface ActionCallbackData {
  artifactId: string
  partId: string
  actionId: string
  action: BoltAction
}

export interface ParserCallbacks {
  onArtifactOpen?: (data: ArtifactCallbackData) => void
  onArtifactClose?: (data: ArtifactCallbackData) => void
  onActionOpen?: (data: ActionCallbackData) => void
  onActionStream?: (data: ActionCallbackData) => void
  onActionClose?: (data: ActionCallbackData) => void
}

// ─── Constants ──────────────────────────────────────────────────────────────

const ARTIFACT_TAG_OPEN = '<boltArtifact'
const ARTIFACT_TAG_CLOSE = '</boltArtifact>'
const ACTION_TAG_OPEN = '<boltAction'
const ACTION_TAG_CLOSE = '</boltAction>'

// ─── State ──────────────────────────────────────────────────────────────────

interface MessageState {
  position: number
  insideArtifact: boolean
  insideAction: boolean
  currentArtifact?: ArtifactData
  currentAction: BoltAction | null
  actionId: number
}

// ─── Parser ─────────────────────────────────────────────────────────────────

export class StreamingArtifactParser {
  private states = new Map<string, MessageState>()
  private callbacks: ParserCallbacks

  constructor(callbacks: ParserCallbacks = {}) {
    this.callbacks = callbacks
  }

  /** Strip all artifact XML from content, returning only prose */
  static stripArtifacts(content: string): string {
    let i = 0
    let output = ''
    while (i < content.length) {
      const start = content.indexOf(ARTIFACT_TAG_OPEN, i)
      if (start === -1) { output += content.slice(i); break }
      output += content.slice(i, start)
      const end = content.indexOf(ARTIFACT_TAG_CLOSE, start)
      if (end === -1) break
      i = end + ARTIFACT_TAG_CLOSE.length
    }
    return output
  }

  /** Parse an incremental chunk of streaming LLM output */
  parse(partId: string, input: string): string {
    let state = this.states.get(partId)
    if (!state) {
      state = { position: 0, insideAction: false, insideArtifact: false, currentAction: null, actionId: 0 }
      this.states.set(partId, state)
    }

    let output = ''
    let i = state.position
    let earlyBreak = false

    while (i < input.length) {
      if (state.insideArtifact) {
        const artifact = state.currentArtifact!

        if (state.insideAction) {
          const currentAction = state.currentAction!
          const closeIdx = input.indexOf(ACTION_TAG_CLOSE, i)

          if (closeIdx !== -1) {
            let content = input.slice(i, closeIdx).trim()
            if (currentAction.type === 'file' && !currentAction.filePath.endsWith('.md')) {
              content = cleanMarkdown(content)
              content = cleanEscapedTags(content)
            }
            content += '\n'
            currentAction.content = content

            this.callbacks.onActionClose?.({
              artifactId: artifact.id, partId,
              actionId: String(state.actionId - 1),
              action: currentAction,
            })
            state.insideAction = false
            state.currentAction = null
            i = closeIdx + ACTION_TAG_CLOSE.length
          } else {
            // Still streaming action content
            if (currentAction.type === 'file') {
              let content = input.slice(i)
              if (!currentAction.filePath.endsWith('.md')) {
                content = cleanMarkdown(content)
                content = cleanEscapedTags(content)
              }
              this.callbacks.onActionStream?.({
                artifactId: artifact.id, partId,
                actionId: String(state.actionId - 1),
                action: { ...currentAction, content, filePath: currentAction.filePath },
              })
            }
            break
          }
        } else {
          const actionIdx = input.indexOf(ACTION_TAG_OPEN, i)
          const closeIdx = input.indexOf(ARTIFACT_TAG_CLOSE, i)

          if (actionIdx !== -1 && (closeIdx === -1 || actionIdx < closeIdx)) {
            const tagEnd = input.indexOf('>', actionIdx)
            if (tagEnd !== -1) {
              state.insideAction = true
              state.currentAction = parseActionTag(input, actionIdx, tagEnd)
              this.callbacks.onActionOpen?.({
                artifactId: artifact.id, partId,
                actionId: String(state.actionId++),
                action: state.currentAction,
              })
              i = tagEnd + 1
            } else { break }
          } else if (closeIdx !== -1) {
            this.callbacks.onArtifactClose?.({ partId, ...artifact })
            state.insideArtifact = false
            state.currentArtifact = undefined
            i = closeIdx + ARTIFACT_TAG_CLOSE.length
          } else { break }
        }
      } else if (input[i] === '<' && input[i + 1] !== '/') {
        let j = i
        let tag = ''
        while (j < input.length && tag.length < ARTIFACT_TAG_OPEN.length) {
          tag += input[j]
          if (tag === ARTIFACT_TAG_OPEN) {
            const next = input[j + 1]
            if (next && next !== '>' && next !== ' ') {
              output += input.slice(i, j + 1); i = j + 1; break
            }
            const openEnd = input.indexOf('>', j)
            if (openEnd !== -1) {
              const fullTag = input.slice(i, openEnd + 1)
              const id = extractAttr(fullTag, 'id') || 'unknown'
              const title = extractAttr(fullTag, 'title') || 'Untitled'
              const type = extractAttr(fullTag, 'type') || 'bundled'

              state.insideArtifact = true
              state.currentArtifact = { id, title, type }
              this.callbacks.onArtifactOpen?.({ partId, id, title, type })
              i = openEnd + 1
            } else { earlyBreak = true }
            break
          } else if (!ARTIFACT_TAG_OPEN.startsWith(tag)) {
            output += input.slice(i, j + 1); i = j + 1; break
          }
          j++
        }
        if (j === input.length && ARTIFACT_TAG_OPEN.startsWith(tag)) break
      } else {
        output += input[i]; i++
      }
      if (earlyBreak) break
    }

    state.position = i
    return output
  }

  reset() { this.states.clear() }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function parseActionTag(input: string, start: number, end: number): FileAction {
  const tag = input.slice(start, end + 1)
  const filePath = extractAttr(tag, 'filePath') || ''
  return { type: 'file', filePath, content: '' }
}

function extractAttr(tag: string, name: string): string | undefined {
  const m = tag.match(new RegExp(`${name}="([^"]*)"`, 'i'))
  return m ? m[1] : undefined
}

function cleanMarkdown(content: string): string {
  const m = content.match(/^\s*```\w*\n([\s\S]*?)\n\s*```\s*$/)
  return m ? m[1] : content
}

function cleanEscapedTags(content: string): string {
  return content.replace(/&lt;/g, '<').replace(/&gt;/g, '>')
}

// ─── Batch parser (non-streaming) ───────────────────────────────────────────

export interface ParsedFile {
  filePath: string
  content: string
}

export interface ParsedArtifact {
  id: string
  title: string
  files: ParsedFile[]
  prose: string
}

/** Parse a complete (non-streaming) LLM response into structured artifacts */
export function parseArtifacts(response: string): ParsedArtifact[] {
  const artifacts: ParsedArtifact[] = []
  let currentArtifact: ParsedArtifact | null = null

  const parser = new StreamingArtifactParser({
    onArtifactOpen(data) {
      currentArtifact = { id: data.id, title: data.title, files: [], prose: '' }
    },
    onActionClose(data) {
      if (currentArtifact && data.action.type === 'file') {
        currentArtifact.files.push({ filePath: data.action.filePath, content: data.action.content })
      }
    },
    onArtifactClose() {
      if (currentArtifact) { artifacts.push(currentArtifact); currentArtifact = null }
    },
  })

  const prose = parser.parse('batch', response)
  if (artifacts.length > 0) artifacts[0].prose = prose.trim()

  return artifacts
}
