import React, { useState, useEffect } from 'react';
import { Folder, FileText, Plus, Save, Clock, ChevronRight, Menu, Trash2, Share2, Users } from 'lucide-react';
import { format } from 'date-fns';

const API_BASE = 'http://localhost:3000/api';

function App() {
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  
  const [folders, setFolders] = useState([]);
  const [notes, setNotes] = useState([]);
  
  const [selectedFolderId, setSelectedFolderId] = useState(null);
  const [selectedNote, setSelectedNote] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Editor states
  const [editorTitle, setEditorTitle] = useState('');
  const [editorContent, setEditorContent] = useState('');

  const [isSharing, setIsSharing] = useState(false);
  const [shareUserId, setShareUserId] = useState('');
  const [shareRole, setShareRole] = useState('viewer');

  useEffect(() => {
    fetchUsers();
    fetchFolders();
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchNotes();
      setSelectedNote(null);
    }
  }, [currentUser]);

  const fetchUsers = async () => {
    try {
      const res = await fetch(`${API_BASE}/users`);
      const data = await res.json();
      setUsers(data);
      if (data.length > 0) setCurrentUser(data[0]);
    } catch (e) { console.error('Failed to fetch users', e); }
  };

  const fetchFolders = async () => {
    try {
      const res = await fetch(`${API_BASE}/folders`);
      setFolders(await res.json());
    } catch (e) { console.error('Failed to fetch folders', e); }
  };

  const fetchNotes = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch(`${API_BASE}/notes?user_id=${currentUser.user_id}`);
      setNotes(await res.json());
    } catch (e) { console.error('Failed to fetch notes', e); }
  };

  const selectNote = async (note) => {
    try {
      const res = await fetch(`${API_BASE}/notes/${note.note_id}?user_id=${currentUser.user_id}`);
      const data = await res.json();
      setSelectedNote(data);
      setEditorTitle(data.title);
      setEditorContent(data.content || '');
    } catch (e) { console.error('Failed to fetch note detail', e); }
  };

  const createFolder = async () => {
    if (!currentUser) return;
    const name = prompt('Folder name:');
    if (!name) return;
    
    try {
      const res = await fetch(`${API_BASE}/folders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, owner_id: currentUser.user_id })
      });
      const newFolder = await res.json();
      setFolders([...folders, newFolder]);
    } catch (e) { console.error('Failed to create folder', e); }
  };

  const createNote = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch(`${API_BASE}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Untitled Note',
          owner_id: currentUser.user_id,
          folder_id: selectedFolderId || null
        })
      });
      const newNote = await res.json();
      setNotes([...notes, newNote]);
      selectNote(newNote);
    } catch (e) { console.error('Failed to create note', e); }
  };

  const saveNote = async () => {
    if (!selectedNote) return;
    try {
      await fetch(`${API_BASE}/notes/${selectedNote.note_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editorTitle,
          folder_id: selectedNote.folder_id,
          content: editorContent
        })
      });
      // Refresh list and keep selection
      fetchNotes();
      selectNote({ ...selectedNote, title: editorTitle, content: editorContent });
    } catch (e) { console.error('Failed to save note', e); }
  };

  const deleteNote = async () => {
    if (!selectedNote || !confirm('Are you sure you want to delete this note?')) return;
    try {
      await fetch(`${API_BASE}/notes/${selectedNote.note_id}`, { method: 'DELETE' });
      setSelectedNote(null);
      fetchNotes();
    } catch (e) { console.error('Failed to delete note', e); }
  };

  const shareNote = async () => {
    if (!selectedNote || !shareUserId) return;
    try {
      await fetch(`${API_BASE}/notes/${selectedNote.note_id}/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: shareUserId, role: shareRole })
      });
      setIsSharing(false);
      alert('Note shared successfully!');
    } catch (e) { console.error('Failed to share note', e); }
  };

  const visibleNotes = notes.filter(n => 
    selectedFolderId ? n.folder_id === selectedFolderId : true
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#0d0f14] text-gray-200 font-sans selection:bg-blue-500/30">
      
      {/* SIDEBAR - Folders */}
      <aside className={`${isSidebarOpen ? 'w-64' : 'w-0'} flex-shrink-0 transition-all duration-300 bg-[#13161e] border-r border-[#252933] flex flex-col`}>
        <div className="p-4 border-b border-[#252933] flex items-center justify-between">
          <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">Antigravity Notes</h1>
        </div>
        
        <div className="p-4 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Folders</span>
            <button onClick={createFolder} className="p-1 hover:bg-gray-800 rounded text-gray-400 hover:text-white transition-colors">
              <Plus size={16} />
            </button>
          </div>
          
          <ul className="space-y-1">
            <li>
              <button 
                onClick={() => setSelectedFolderId(null)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all ${selectedFolderId === null ? 'bg-blue-500/10 text-blue-400' : 'hover:bg-gray-800/50 text-gray-400 hover:text-gray-200'}`}
              >
                <Folder size={16} className={selectedFolderId === null ? 'text-blue-400' : ''} />
                All Notes
              </button>
            </li>
            {folders.map(f => (
              <li key={f.folder_id}>
                <button 
                  onClick={() => setSelectedFolderId(f.folder_id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all ${selectedFolderId === f.folder_id ? 'bg-blue-500/10 text-blue-400' : 'hover:bg-gray-800/50 text-gray-400 hover:text-gray-200'}`}
                >
                  <Folder size={16} className={selectedFolderId === f.folder_id ? 'text-blue-400' : ''} />
                  {f.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
        
        {/* User Selection Footer */}
        <div className="p-4 border-t border-[#252933] bg-[#0d0f14]/50">
          <div className="text-xs text-gray-500 mb-2">Active User</div>
          <select 
            className="w-full bg-[#1a1d27] border border-[#252933] text-sm rounded px-2 py-1.5 focus:outline-none focus:border-blue-500"
            value={currentUser?.user_id || ''}
            onChange={(e) => setCurrentUser(users.find(u => u.user_id == e.target.value))}
          >
            {users.map(u => (
              <option key={u.user_id} value={u.user_id}>{u.name}</option>
            ))}
          </select>
        </div>
      </aside>

      {/* NOTES LIST */}
      <div className="w-80 flex-shrink-0 border-r border-[#252933] bg-[#0d0f14] flex flex-col">
        <div className="p-4 border-b border-[#252933] flex items-center justify-between bg-[#13161e]/50">
          <div className="flex items-center gap-2">
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-1 hover:bg-gray-800 rounded text-gray-400 transition-colors">
              <Menu size={18} />
            </button>
            <h2 className="font-medium text-gray-200">Notes</h2>
          </div>
          <button onClick={createNote} className="p-1.5 bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors shadow-[0_0_15px_rgba(59,130,246,0.3)]">
            <Plus size={16} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {visibleNotes.length === 0 ? (
            <div className="text-center text-sm text-gray-500 mt-10">No notes found.</div>
          ) : (
            visibleNotes.map(n => (
              <div 
                key={n.note_id} 
                onClick={() => selectNote(n)}
                className={`p-3 rounded-xl border transition-all cursor-pointer group ${selectedNote?.note_id === n.note_id ? 'bg-[#1a1d27] border-blue-500/30 shadow-[0_4px_20px_rgba(0,0,0,0.2)]' : 'bg-[#13161e] border-transparent hover:border-[#252933] hover:bg-[#161922]'}`}
              >
                <h3 className={`font-medium text-sm truncate mb-1 ${selectedNote?.note_id === n.note_id ? 'text-blue-400' : 'text-gray-200 group-hover:text-blue-400'}`}>{n.title || 'Untitled'}</h3>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Clock size={12} />
                  <span>{format(new Date(n.created_at), 'MMM d, yyyy')}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* MAIN EDITOR */}
      <main className="flex-1 flex flex-col bg-[#0a0c10] relative">
        {selectedNote ? (
          <>
            <div className="h-14 border-b border-[#252933] flex items-center justify-between px-6 bg-[#0d0f14]/80 backdrop-blur-md sticky top-0 z-10">
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <span>{folders.find(f => f.folder_id === selectedNote.folder_id)?.name || 'All Notes'}</span>
                <ChevronRight size={14} />
                <span className="text-gray-300">{editorTitle}</span>
              </div>
              <div className="flex items-center gap-2">
                {(selectedNote.role === 'owner' || selectedNote.role === 'admin') && (
                  <button 
                    onClick={() => setIsSharing(!isSharing)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${isSharing ? 'bg-blue-500/20 text-blue-400 border border-blue-500/50' : 'bg-[#1a1d27] hover:bg-gray-800 text-gray-300 border border-[#252933]'}`}
                  >
                    <Share2 size={16} />
                    Share
                  </button>
                )}
                {(selectedNote.role === 'owner' || selectedNote.role === 'admin') && (
                  <button 
                    onClick={deleteNote}
                    className="flex items-center gap-2 px-3 py-1.5 bg-[#1a1d27] hover:bg-red-500/10 hover:text-red-400 border border-[#252933] hover:border-red-500/30 rounded-lg text-sm font-medium transition-all text-gray-300"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
                {selectedNote.role !== 'viewer' && (
                  <button 
                    onClick={saveNote}
                    className="flex items-center gap-2 px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-all shadow-[0_0_10px_rgba(37,99,235,0.3)] ml-2"
                  >
                    <Save size={16} />
                    Save
                  </button>
                )}
              </div>
            </div>

            {isSharing && (
              <div className="bg-[#13161e] border-b border-[#252933] p-4 flex items-center justify-center gap-4 text-sm z-0">
                <div className="flex items-center gap-2 text-gray-400">
                  <Users size={16} />
                  Share with:
                </div>
                <select 
                  className="bg-[#1a1d27] border border-[#252933] text-gray-200 rounded px-3 py-1.5 focus:outline-none focus:border-blue-500"
                  value={shareUserId}
                  onChange={(e) => setShareUserId(e.target.value)}
                >
                  <option value="" disabled>Select User</option>
                  {users.filter(u => u.user_id !== currentUser?.user_id).map(u => (
                    <option key={u.user_id} value={u.user_id}>{u.name}</option>
                  ))}
                </select>
                <select 
                  className="bg-[#1a1d27] border border-[#252933] text-gray-200 rounded px-3 py-1.5 focus:outline-none focus:border-blue-500"
                  value={shareRole}
                  onChange={(e) => setShareRole(e.target.value)}
                >
                  <option value="viewer">Viewer</option>
                  <option value="editor">Editor</option>
                  <option value="admin">Admin</option>
                </select>
                <button 
                  onClick={shareNote}
                  disabled={!shareUserId}
                  className="px-4 py-1.5 bg-blue-500/20 text-blue-400 border border-blue-500/30 hover:bg-blue-500/30 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Confirm
                </button>
              </div>
            )}
            
            <div className="flex-1 overflow-y-auto p-12 max-w-4xl mx-auto w-full">
              <input
                type="text"
                value={editorTitle}
                onChange={(e) => setEditorTitle(e.target.value)}
                readOnly={selectedNote.role === 'viewer'}
                className={`w-full bg-transparent text-4xl font-bold text-gray-100 placeholder-gray-700 outline-none mb-8 ${selectedNote.role === 'viewer' ? 'cursor-not-allowed opacity-80' : ''}`}
                placeholder="Note Title"
              />
              <textarea
                value={editorContent}
                onChange={(e) => setEditorContent(e.target.value)}
                readOnly={selectedNote.role === 'viewer'}
                className={`w-full h-[60vh] bg-transparent text-gray-300 leading-relaxed outline-none resize-none placeholder-gray-700 ${selectedNote.role === 'viewer' ? 'cursor-not-allowed opacity-80' : ''}`}
                placeholder="Start typing your note here..."
              />
              
              {selectedNote.versions && selectedNote.versions.length > 0 && (
                <div className="mt-12 pt-8 border-t border-[#252933]">
                  <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Version History</h4>
                  <div className="space-y-3">
                    {selectedNote.versions.map((v, i) => (
                      <div key={v.version_id} className="text-xs flex items-center gap-4 text-gray-400 bg-[#13161e] p-3 rounded-lg border border-[#252933]">
                        <span className="w-6 h-6 rounded-full bg-[#1a1d27] flex items-center justify-center text-gray-500 font-mono">v{selectedNote.versions.length - i}</span>
                        <span>{format(new Date(v.created_at), 'MMM d, yyyy HH:mm:ss')}</span>
                        <span className="truncate flex-1 text-gray-500 ml-4">{v.content?.substring(0, 50)}...</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
            <div className="w-20 h-20 rounded-2xl bg-[#13161e] border border-[#252933] flex items-center justify-center mb-6 shadow-2xl">
              <FileText size={32} className="text-gray-600" />
            </div>
            <h2 className="text-xl font-medium text-gray-300 mb-2">No Note Selected</h2>
            <p className="text-sm text-gray-600 max-w-sm text-center">Select a note from the sidebar or create a new one to start writing.</p>
          </div>
        )}
      </main>
      
    </div>
  );
}

export default App;
