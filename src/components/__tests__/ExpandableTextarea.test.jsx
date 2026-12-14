import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { it, expect, vi } from 'vitest';
import ExpandableTextarea from '../ExpandableTextarea.jsx';
it('expands and collapses without submitting or changing the draft', () => {
 const submit=vi.fn(e=>e.preventDefault());
 const change=vi.fn();
 render(<form onSubmit={submit}><ExpandableTextarea aria-label="Notas" value="Texto original" onChange={change}/></form>);
 const field=screen.getByRole('textbox',{name:'Notas'});
 fireEvent.click(screen.getByRole('button',{name:'expandir campo'}));
 expect(parseInt(field.style.height)).toBeGreaterThanOrEqual(300);
 fireEvent.click(screen.getByRole('button',{name:'recolher campo'}));
 expect(parseInt(field.style.height)).toBeLessThanOrEqual(240);
 expect(field.value).toBe('Texto original');
 expect(submit).not.toHaveBeenCalled();
 expect(change).not.toHaveBeenCalled();
});
