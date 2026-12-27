import React, { useRef, useState } from 'react';
import { Bold, Italic, Heading2, List, ListOrdered, Code, SquareCode, TextQuote, Eye, Pencil } from 'lucide-react';
import './NoteEditor.css';
import { useNoteSuggestions } from './NoteSuggestions';

const tick = String.fromCharCode(96);
const fence = tick.repeat(3);

function inline(text) {
    const parts = text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`|\*[^*\n]+\*)/g);
    return parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
        if (part.startsWith(tick) && part.endsWith(tick)) return <code key={i}>{part.slice(1, -1)}</code>;
        if (part.startsWith('*') && part.endsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>;
        return <React.Fragment key={i}>{part}</React.Fragment>;
    });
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
            blocks.push(<pre key={i}><code>{code.join('\n')}</code></pre>);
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
        const tag = node.tagName.toLowerCase();
        const children = Array.from(node.childNodes).map(read).join('');
        if (tag === 'br') return '\n';
        if (tag === 'b' || tag === 'strong') return '**' + children + '**';
        if (tag === 'i' || tag === 'em') return '*' + children + '*';
        if (tag === 'pre') return fence + '\n' + node.textContent.replace(/\u200b/g, '') + '\n' + fence + '\n';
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
    const initial = useRef(value);
    const sync = () => { if (editorRef.current) onChange(serializeNote(editorRef.current)); };
    return <div className="note-rich-input" ref={editorRef} contentEditable suppressContentEditableWarning
        role="textbox" aria-label="Study note" aria-multiline="true" data-placeholder="Write your approach, edge cases, or reminders…"
        onInput={sync} onPaste={event => {
            event.preventDefault();
            document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
            sync();
        }}>
        {initial.current.trim() ? <NoteContent text={initial.current} /> : null}
    </div>;
}

const NoteEditor = ({ value = '', onChange }) => {
    const input = useRef(null);
    const suggestions = useNoteSuggestions();
    const [revision, setRevision] = useState(0);
    const [preview, setPreview] = useState(() => Boolean(value.trim()));
    const insertSuggestion = suggestion => {
        onChange(suggestion.text);
        setRevision(current => current + 1);
        setPreview(false);
    };
    const apply = tool => {
        const el = input.current;
        if (!el) return;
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
    return <div className="note-editor">
        <div className="note-editor-top">
            <div className="note-editor-tools" aria-label="Text formatting">
                {tools.map(tool => <button key={tool.label} type="button" disabled={preview} title={tool.label}
                    aria-label={tool.label} onMouseDown={e => e.preventDefault()} onClick={() => apply(tool)}><tool.icon size={16} /></button>)}
            </div>
            <button type="button" className="note-preview-toggle" aria-pressed={preview} onClick={() => setPreview(!preview)}>
                {preview ? <Pencil size={15} /> : <Eye size={15} />}{preview ? 'Edit' : 'Preview'}
            </button>
        </div>
        {preview ? <div className="note-preview"><NoteContent text={value || 'Nothing to preview yet.'} /></div> :
            <EditableNote key={revision} value={value} onChange={onChange} editorRef={input} />}
        <div className="note-editor-hint">{preview ? 'Previewing your saved note. Select Edit to make changes.' : 'Select text or use the toolbar to format it.'}</div>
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
