import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App';
// @ts-ignore
import { moveRelative, moveToTrash, TRASH_ID, withoutTrash, isInTrash, findNode } from '../../src/state/tree.js';

// Faz C: Binder'da yeniden adlandırma, taşıma, Çöp Kutusu'na silme ve seçili klasöre ekleme.

const doc = (id: string) => ({ id, type: 'doc', title: id, content: '' });
const tree = () => [
  { id: 'A', type: 'folder', title: 'A', children: [doc('a1'), doc('a2'), doc('a3')] },
  { id: 'B', type: 'folder', title: 'B', children: [doc('b1')] },
];
const ids = (nodes: any[]) => nodes.map((n) => n.id);

describe('tree: moveRelative', () => {
  it('moves before/after a sibling, counting the index after removal', () => {
    expect(ids(moveRelative(tree(), 'a1', 'a3', 'after')[0].children)).toEqual(['a2', 'a3', 'a1']);
    expect(ids(moveRelative(tree(), 'a3', 'a1', 'before')[0].children)).toEqual(['a3', 'a1', 'a2']);
  });

  it('moves into another folder and keeps the same node object (unchanged content is not re-sent)', () => {
    const t = tree();
    const moved = moveRelative(t, 'a2', 'B', 'inside');
    expect(ids(moved[1].children)).toEqual(['b1', 'a2']);
    expect(moved[1].children[1]).toBe(t[0].children[1]);
  });

  it('refuses to move a folder into itself or its own child', () => {
    const t = tree();
    expect(moveRelative(t, 'A', 'A', 'inside')).toBe(t);
    expect(moveRelative(t, 'A', 'a2', 'after')).toBe(t);
  });
});

describe('tree: trash', () => {
  it('creates the trash folder once and moves items into it', () => {
    let t = moveToTrash(tree(), 'a1');
    t = moveToTrash(t, 'B');
    expect(ids(t)).toEqual(['A', TRASH_ID]);
    expect(ids(findNode(t, TRASH_ID).children)).toEqual(['a1', 'B']);
    expect(isInTrash(t, 'b1')).toBe(true);
    expect(isInTrash(t, 'a2')).toBe(false);
    expect(ids(withoutTrash(t))).toEqual(['A']);
  });
});

describe('App binder actions', () => {
  afterEach(() => vi.restoreAllMocks());
  const binder = () => screen.getByRole('tree', { name: 'Proje ağacı' });

  it('renames a document from the binder', async () => {
    render(<App />);
    fireEvent.click(within(binder()).getByLabelText('Bölüm 2: İpucu yeniden adlandır'));
    const input = within(binder()).getByDisplayValue('Bölüm 2: İpucu');
    fireEvent.change(input, { target: { value: 'Bölüm 2: Sır' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(within(binder()).getByText('Bölüm 2: Sır')).toBeInTheDocument());
  });

  it('deletes into the trash first, then permanently after confirmation', async () => {
    render(<App />);
    fireEvent.click(within(binder()).getByLabelText('Karakter: Eren sil'));
    await waitFor(() => expect(within(binder()).getByText('Çöp Kutusu')).toBeInTheDocument());
    // Çöp Kutusu kapalı eklenir; kullanıcı açınca silinen belge oradadır.
    expect(within(binder()).queryByText('Karakter: Eren')).not.toBeInTheDocument();
    fireEvent.click(within(binder()).getByText('Çöp Kutusu'));
    expect(within(binder()).getByText('Karakter: Eren')).toBeInTheDocument();

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    fireEvent.click(within(binder()).getByLabelText('Karakter: Eren sil'));
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('geri alınamaz'));
    await waitFor(() => expect(within(binder()).queryByText('Karakter: Eren')).not.toBeInTheDocument());
  });

  it('adds a new document to the selected document’s folder and opens it', async () => {
    render(<App />);
    fireEvent.click(within(binder()).getByText('Karakter: Eren'));
    act(() => { fireEvent.click(screen.getByTitle('Yeni doküman ekle')); });
    const notes = within(binder()).getByText('Araştırma & Notlar').closest('li') as HTMLElement;
    await waitFor(() => expect(within(notes).getByText('Yeni Bölüm')).toBeInTheDocument());
    expect(screen.getByRole('tab', { name: /Yeni Bölüm/ })).toBeInTheDocument();
  });
});
