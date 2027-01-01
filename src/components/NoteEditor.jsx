import { createPortal } from 'react-dom';
import React, { useRef, useState } from 'react';
import { Bold, Italic, Heading2, List, ListOrdered, Code, SquareCode, TextQuote, Eye, Pencil, Link2, Copy, Check, Maximize2, X } from 'lucide-react';
import './NoteEditor.css';
import { useNoteSuggestions } from '../utils/noteSuggestionsContext';

const tick = String.fromCharCode(96);
const fence = tick.repeat(3);

function inline(text) {
    const parts = text.split(/(\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*\n]+\*\*|`[^`\n]+`|\*[^*\n]+\*)/g);
    return parts.map((part, i) => {
        const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
        if (link) return <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer" onClick={event => event.stopPropagation()}>{link[1]}</a>;
        if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
        if (part.startsWith(tick) && part.endsWith(tick)) return <code key={i}>{part.slice(1, -1)}</code>;
        if (part.startsWith('*') && part.endsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>;
        return <React.Fragment key={i}>{part}</React.Fragment>;
    });
}

function PythonText({ text }) {
    const tokens = text.split(/(#[^\n]*|"(?:\\.|[^"\n])*"|'(?:\\.|[^'\n])*'|\b(?:def|class|return|if|elif|else|for|while|in|import|from|as|try|except|finally|with|pass|break|continue|and|or|not|is|None|True|False|lambda|yield|async|await)\b|\b\d+(?:\.\d+)?\b)/g);
    return tokens.map((token, index) => {
        const kind = token.startsWith('#') ? 'comment' : /^["']/.test(token) ? 'string' :
            /^\d/.test(token) ? 'number' : /^(def|class|return|if|elif|else|for|while|in|import|from|as|try|except|finally|with|pass|break|continue|and|or|not|is|None|True|False|lambda|yield|async|await)$/.test(token) ? 'keyword' : '';
        return kind ? <span key={index} className={'python-token-' + kind}>{token}</span> : token;
    });
}

function CodeBlock({ text }) {
    const [copied, setCopied] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const copyCode = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
        } catch {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            const success = document.execCommand('copy');
            textarea.remove();
            if (success) {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1600);
            }
        }
    };
    return <>
        <div className="note-code-block">
            <div className="note-code-actions" data-note-copy-control>
                <button type="button" className="note-code-copy" onClick={copyCode}
                    aria-label={copied ? 'Code copied' : 'Copy code'} title={copied ? 'Copied' : 'Copy code'}>
                    {copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'Copied' : 'Copy'}
                </button>
                <button type="button" className="note-code-copy" onClick={() => setExpanded(true)}
                    aria-label="View code in full screen" title="View code in full screen">
                    <Maximize2 size={14} />View
                </button>
            </div>
            <pre className="python-code-block"><code><PythonText text={text} /></code></pre>
        </div>
        {expanded && createPortal(<div className="note-code-overlay" data-note-copy-control role="dialog" aria-modal="true" aria-label="Code full view"
            onMouseDown={event => { if (event.target === event.currentTarget) setExpanded(false); }}>
            <section className="note-code-fullview">
                <header><strong>Code</strong><button type="button" onClick={() => setExpanded(false)} aria-label="Close full view"><X size={18} /></button></header>
                <pre className="python-code-block"><code><PythonText text={text} /></code></pre>
            </section>
        </div>, document.body)}
    </>;
}

export function NoteContent({ text = '' }) {
    const lines = text.split('\n');
    const blocks = [];
    for (let i = 0; i < lines.length;) {
        const line = lines[i];
        if (line.trim().startsWith(fence)) {
            const code = [];
            i++;
            while (i < lines.length && !lines[i].trim().startsWith(fence)) code.push(lines[i++]);
            if (i < lines.length) i++;
            blocks.push(<CodeBlock key={i} text={code.join('\n')} />);
        } else if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
            const ordered = /^\s*\d+\./.test(line);
            const pattern = ordered ? /^\s*\d+\.\s+/ : /^\s*[-*]\s+/;
            const items = [];
            while (i < lines.length && pattern.test(lines[i])) {
                items.push(<li key={i}>{inline(lines[i].replace(pattern, ''))}</li>);
                i++;
            }
            blocks.push(ordered ? <ol key={i}>{items}</ol> : <ul key={i}>{items}</ul>);
        } else {
            const key = i++;
            if (/^#{1,3}\s/.test(line)) blocks.push(<h4 key={key}>{inline(line.replace(/^#{1,3}\s+/, ''))}</h4>);
            else if (/^>\s?/.test(line)) blocks.push(<blockquote key={key}>{inline(line.replace(/^>\s?/, ''))}</blockquote>);
            else if (line.trim()) blocks.push(<p key={key}>{inline(line)}</p>);
            else blocks.push(<div className="note-blank" key={key} />);
        }
    }
    return <div className="note-content">{blocks}</div>;
}

export function NotePreview({ text }) {
    if (!text?.trim()) return null;
    return <aside className="study-note-preview" aria-label="Study note">
        <div className="study-note-preview-label"><TextQuote size={13} /> Study note</div>
        <div className="study-note-preview-body"><NoteContent text={text} /></div>
    </aside>;
}

// Convert the editable DOM back to the same Markdown format used by saved notes.
function serializeNote(root) {
    const read = node => {
        if (node.nodeType === Node.TEXT_NODE) return node.textContent.replace(/\u200b/g, '');
        if (node.nodeType !== Node.ELEMENT_NODE) return '';
        if (node.hasAttribute('data-note-copy-control')) return '';
        const tag = node.tagName.toLowerCase();
        const children = Array.from(node.childNodes).map(read).join('');
        if (tag === 'a') {
            const href = node.getAttribute('href') || '';
            return /^https?:\/\//i.test(href) ? '[' + children + '](' + href + ')' : children;
        }
        if (tag === 'br') return '\n';
        if (tag === 'b' || tag === 'strong') return '**' + children + '**';
        if (tag === 'i' || tag === 'em') return '*' + children + '*';
        if (tag === 'pre') return fence + 'python\n' + node.textContent.replace(/\u200b/g, '') + '\n' + fence + '\n';
        if (tag === 'code') return tick + children + tick;
        if (tag === 'blockquote') return children.trim().split('\n').map(line => '> ' + line).join('\n') + '\n';
        if (/^h[1-6]$/.test(tag)) return '## ' + children.trim() + '\n';
        if (tag === 'ul' || tag === 'ol') {
            return Array.from(node.children).map((item, i) =>
                (tag === 'ol' ? (i + 1) + '. ' : '- ') + read(item).trim()
            ).join('\n') + '\n';
        }
        if (tag === 'div' || tag === 'p') return children + '\n';
        return children;
    };
    return Array.from(root.childNodes).map(read).join('').replace(/\n{3,}/g, '\n\n').replace(/\n$/, '');
}

const tools = [
    { label: 'Link', icon: Link2, command: 'link' },
    { label: 'Bold', icon: Bold, command: 'bold' },
    { label: 'Italic', icon: Italic, command: 'italic' },
    { label: 'Heading', icon: Heading2, command: 'formatBlock', value: 'h2' },
    { label: 'Bullet list', icon: List, command: 'insertUnorderedList' },
    { label: 'Numbered list', icon: ListOrdered, command: 'insertOrderedList' },
    { label: 'Inline code', icon: Code, command: 'inlineCode' },
    { label: 'Code block', icon: SquareCode, command: 'formatBlock', value: 'pre' },
    { label: 'Quote', icon: TextQuote, command: 'formatBlock', value: 'blockquote' }
];

function EditableNote({ value, onChange, editorRef }) {
    // Keep the initial React children stable while the browser edits the document.
    const [initial] = useState(value);
    const sync = () => { if (editorRef.current) onChange(serializeNote(editorRef.current)); };
    return <div className="note-rich-input" ref={editorRef} contentEditable suppressContentEditableWarning
        role="textbox" aria-label="Study note" aria-multiline="true" data-placeholder="Write your approach, edge cases, or reminders…"
        onInput={sync} onPaste={event => {
            event.preventDefault();
            document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
            sync();
        }}>
        {initial.trim() ? <NoteContent text={initial} /> : null}
    </div>;
}

const NoteEditor = ({ value = '', onChange }) => {
    const input = useRef(null);
    const suggestions = useNoteSuggestions();
    const [revision, setRevision] = useState(0);
    const [linkOpen, setLinkOpen] = useState(false);
    const [linkUrl, setLinkUrl] = useState('');
    const [linkLabel, setLinkLabel] = useState('');
    const [linkError, setLinkError] = useState('');
    const linkRange = useRef(null);
    const [pythonOpen, setPythonOpen] = useState(false);
    const [pythonCode, setPythonCode] = useState('');
    const savedRange = useRef(null);
    const openPython = () => {
        const selection = window.getSelection();
        savedRange.current = selection?.rangeCount && input.current?.contains(selection.anchorNode)
            ? selection.getRangeAt(0).cloneRange() : null;
        setPythonCode(savedRange.current?.toString() || '');
        setPythonOpen(true);
    };
    const insertPython = () => {
        const el = input.current;
        if (!el) return;
        el.focus();
        const pre = document.createElement('pre');
        const code = document.createElement('code');
        code.textContent = pythonCode;
        pre.appendChild(code);
        const range = savedRange.current;
        if (range && el.contains(range.commonAncestorContainer)) {
            range.deleteContents();
            range.insertNode(pre);
            range.setStartAfter(pre);
            range.collapse(true);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
        } else {
            el.appendChild(pre);
        }
        onChange(serializeNote(el));
        setPythonOpen(false);
    };
    const [preview, setPreview] = useState(() => Boolean(value.trim()));
    const insertSuggestion = suggestion => {
        onChange(suggestion.text);
        setRevision(current => current + 1);
        setPreview(false);
    };
    const apply = tool => {
        const el = input.current;
        if (!el) return;
        if (tool.command === 'link') {
            const selection = window.getSelection();
            linkRange.current = selection?.rangeCount && el.contains(selection.anchorNode)
                ? selection.getRangeAt(0).cloneRange() : null;
            setLinkLabel(linkRange.current?.toString() || '');
            setLinkUrl('');
            setLinkError('');
            setLinkOpen(true);
            return;
        }
        if (tool.label === 'Code block') { openPython(); return; }
        el.focus();
        if (tool.command === 'inlineCode') {
            const selection = window.getSelection();
            if (selection?.rangeCount && el.contains(selection.anchorNode)) {
                const range = selection.getRangeAt(0);
                const code = document.createElement('code');
                code.appendChild(range.extractContents());
                if (!code.textContent) code.textContent = '\u200b';
                range.insertNode(code);
                range.selectNodeContents(code);
                range.collapse(false);
                selection.removeAllRanges();
                selection.addRange(range);
            }
        } else {
            document.execCommand(tool.command, false, tool.value || null);
        }
        onChange(serializeNote(el));
    };
    const insertLink = event => {
        event.preventDefault();
        const url = linkUrl.trim();
        try {
            const parsed = new URL(url);
            if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
        } catch {
            setLinkError('Enter a valid https:// or http:// URL.');
            return;
        }
        const el = input.current;
        if (!el) return;
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.textContent = linkLabel.trim() || url;
        const range = linkRange.current;
        if (range && el.contains(range.commonAncestorContainer)) {
            range.deleteContents();
            range.insertNode(anchor);
        } else el.appendChild(anchor);
        onChange(serializeNote(el));
        setLinkOpen(false);
    };
    return <div className="note-editor">
        <div className="note-editor-top">
            <div className="note-editor-tools" aria-label="Text formatting">
                {tools.map(tool => <button key={tool.label} type="button" disabled={preview} title={tool.label === 'Code block' ? 'Python code block' : tool.label}
                    aria-label={tool.label === 'Code block' ? 'Python code block' : tool.label} onMouseDown={e => e.preventDefault()} onClick={() => apply(tool)}><tool.icon size={16} /></button>)}
            </div>
            <button type="button" className="note-preview-toggle" aria-pressed={preview} onClick={() => setPreview(!preview)}>
                {preview ? <Pencil size={15} /> : <Eye size={15} />}{preview ? 'Edit' : 'Preview'}
            </button>
        </div>
        {preview ? <div className="note-preview"><NoteContent text={value || 'Nothing to preview yet.'} /></div> :
            <EditableNote key={revision} value={value} onChange={onChange} editorRef={input} />}
        <div className="note-editor-hint">{preview ? 'Previewing your saved note. Select Edit to make changes.' : 'Select text or use the toolbar to format it.'}</div>
        {linkOpen && createPortal(
            <div className="note-link-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setLinkOpen(false); }}>
                <form className="note-link-dialog" role="dialog" aria-modal="true" aria-label="Insert link"
                    onSubmit={insertLink} onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); setLinkOpen(false); } }}>
                    <h3>Insert link</h3>
                    <label>Display text<input value={linkLabel} onChange={e => setLinkLabel(e.target.value)} placeholder="Link text" /></label>
                    <label>URL<input autoFocus value={linkUrl} onChange={e => setLinkUrl(e.target.value)} placeholder="https://example.com" /></label>
                    {linkError && <p role="alert">{linkError}</p>}
                    <div className="python-editor-actions">
                        <button type="button" onClick={() => setLinkOpen(false)}>Cancel</button>
                        <button type="submit">Add link</button>
                    </div>
                </form>
            </div>, document.body
        )}
        {pythonOpen && <div className="python-editor-panel" role="dialog" aria-label="Python code block">
            <div className="python-editor-heading"><strong>Python code</strong><span>Python</span></div>
            <textarea autoFocus spellCheck={false} value={pythonCode} onChange={event => setPythonCode(event.target.value)}
                placeholder="Write Python code here..."
                onKeyDown={event => {
                    if (event.key === 'Tab') {
                        event.preventDefault();
                        const el = event.currentTarget;
                        const start = el.selectionStart, end = el.selectionEnd;
                        setPythonCode(pythonCode.slice(0, start) + '    ' + pythonCode.slice(end));
                        requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = start + 4; });
                    }
                }} />
            <div className="python-editor-actions">
                <button type="button" onClick={() => setPythonOpen(false)}>Cancel</button>
                <button type="button" disabled={!pythonCode.trim()} onClick={insertPython}>Insert code</button>
            </div>
        </div>}
        {!preview && !value.trim() && suggestions.length > 0 && <div className="note-suggestions">
            <div className="note-suggestions-heading">Suggested notes <span>Used on 4+ questions</span></div>
            {suggestions.map(suggestion => <button type="button" key={suggestion.text}
                onClick={() => insertSuggestion(suggestion)}>
                <span className="note-suggestion-text">{suggestion.text}</span>
                <small>Used {suggestion.count} times</small>
            </button>)}
        </div>}
    </div>;
};

export default NoteEditor;
