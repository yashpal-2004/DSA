import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

const options = [
    ['solved', 'Most solved'], ['remaining', 'Most remaining'],
    ['high', 'Highest progress'], ['low', 'Lowest progress'], ['study', 'Study order']
];

export default function SortDropdown({ value, onChange, includeThreshold = false }) {
    const availableOptions = includeThreshold
        ? [...options.slice(0, 4), ['threshold', 'Fewest questions to threshold'], options[4]]
        : options;
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);
    const root = useRef(null);
    const trigger = useRef(null);
    useEffect(() => {
        if (!open) return;
        const outside = event => { if (!root.current?.contains(event.target)) setOpen(false); };
        document.addEventListener('pointerdown', outside);
        return () => document.removeEventListener('pointerdown', outside);
    }, [open]);
    const show = () => {
        setActive(Math.max(0, availableOptions.findIndex(([id]) => id === value)));
        setOpen(true);
    };
    const choose = index => {
        onChange(availableOptions[index][0]);
        setOpen(false);
        trigger.current?.focus();
    };
    const keyDown = event => {
        if (event.key === 'Escape') { setOpen(false); return; }
        if (event.key === 'Tab') { setOpen(false); return; }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            if (!open) show();
            else setActive(i => (i + (event.key === 'ArrowDown' ? 1 : -1) + availableOptions.length) % availableOptions.length);
        } else if (open && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault(); choose(active);
        }
    };
    return <div className="mastery-sort" ref={root} onKeyDown={keyDown}>
        <span id="mastery-sort-label">Sort by</span>
        <div className="mastery-sort-control">
            <button ref={trigger} type="button" className="mastery-sort-trigger"
                role="combobox" aria-labelledby="mastery-sort-label" aria-expanded={open}
                aria-controls="mastery-sort-options" aria-haspopup="listbox"
                aria-activedescendant={open ? 'mastery-sort-option-' + active : undefined}
                onClick={() => open ? setOpen(false) : show()}>
                {availableOptions.find(([id]) => id === value)?.[1]} <ChevronDown size={16} />
            </button>
            {open && <div className="mastery-sort-menu" id="mastery-sort-options" role="listbox" aria-labelledby="mastery-sort-label">
                {availableOptions.map(([id, label], index) => <div key={id} id={'mastery-sort-option-' + index}
                    role="option" aria-selected={value === id}
                    className={active === index ? 'is-active' : ''}
                    onPointerMove={() => setActive(index)} onMouseDown={event => event.preventDefault()}
                    onClick={() => choose(index)}>
                    {label}{value === id && <Check size={15} />}
                </div>)}
            </div>}
        </div>
    </div>;
}
