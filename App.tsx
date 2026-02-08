
import React, { useState, useEffect, useRef } from 'react';
import { NodeType, WorkspaceNode } from './types';
import { PlusIcon, ChatIcon, SearchIcon, ImageIcon, MoonIcon, SunIcon, ScanIcon, ExportIcon, ImportIcon, ArticleIcon } from './components/Icons';
import WorkspaceNodeCard from './components/WorkspaceNodeCard';

const STORAGE_KEY = 'gemini-studio-workspace-nodes';

const App: React.FC = () => {
  const [nodes, setNodes] = useState<WorkspaceNode[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [lastSaved, setLastSaved] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const nodesRef = useRef<WorkspaceNode[]>(nodes);
  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    const savedNodes = localStorage.getItem(STORAGE_KEY);
    if (savedNodes) {
      try {
        const parsed = JSON.parse(savedNodes);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setNodes(parsed);
          setSelectedNodeId(parsed[0].id);
          setLastSaved(new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }));
        }
      } catch (e) {
        console.error("فشل في استعادة البيانات", e);
      }
    }
    
    const savedTheme = localStorage.getItem('gemini-studio-theme') as 'dark' | 'light';
    if (savedTheme) setTheme(savedTheme);
  }, []);

  useEffect(() => {
    const saveInterval = setInterval(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nodesRef.current));
      setLastSaved(new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 30000);
    return () => clearInterval(saveInterval);
  }, []);

  useEffect(() => {
    document.body.className = theme;
    localStorage.setItem('gemini-studio-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  const exportWorkspace = () => {
    const dataStr = JSON.stringify(nodes, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', `gemini-pro-backup-${new Date().toISOString().slice(0, 10)}.json`);
    linkElement.click();
  };

  const importWorkspace = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedNodes = JSON.parse(e.target?.result as string);
        if (Array.isArray(importedNodes)) {
          setNodes([...importedNodes, ...nodes]);
          if (importedNodes.length > 0) setSelectedNodeId(importedNodes[0].id);
          localStorage.setItem(STORAGE_KEY, JSON.stringify([...importedNodes, ...nodes]));
        }
      } catch (err) {
        alert("فشل في استيراد الملف.");
      }
    };
    reader.readAsText(file);
  };

  const addNode = (type: NodeType) => {
    const newNode: WorkspaceNode = {
      id: Math.random().toString(36).substring(7),
      type,
      title: `مهمة ${nodes.length + 1}`,
      content: '',
      status: 'idle',
      timestamp: Date.now(),
      metadata: type === NodeType.ARTICLE ? {
        articleTitle: '',
        focusKeyword: '',
        relatedKeyword: '',
        writingStyle: 'إعلامي',
        wordCount: 1000
      } : undefined
    };
    const updatedNodes = [newNode, ...nodes];
    setNodes(updatedNodes);
    setSelectedNodeId(newNode.id);
    setShowAddMenu(false);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedNodes));
  };

  const updateNode = (id: string, updates: Partial<WorkspaceNode>) => {
    setNodes(prev => prev.map(n => n.id === id ? { ...n, ...updates } : n));
  };

  const deleteNode = (id: string) => {
    const updatedNodes = nodes.filter(n => n.id !== id);
    setNodes(updatedNodes);
    if (selectedNodeId === id) {
      setSelectedNodeId(updatedNodes.length > 0 ? updatedNodes[0].id : null);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedNodes));
  };

  const selectedNode = nodes.find(n => n.id === selectedNodeId);

  return (
    <div className={`min-h-screen max-h-screen transition-all duration-500 flex flex-col selection:bg-indigo-500/30 overflow-hidden ${theme === 'dark' ? 'bg-[#020617] text-slate-100' : 'bg-slate-50 text-slate-900'}`} dir="rtl">
      
      {/* Decorative Orbs */}
      <div className={`fixed top-[-20%] right-[-10%] w-[60%] h-[60%] blur-[120px] rounded-full -z-10 pointer-events-none opacity-40 animate-pulse ${theme === 'dark' ? 'bg-indigo-600/20' : 'bg-indigo-400/10'}`}></div>
      
      {/* Header */}
      <header className={`h-20 border-b glass-panel flex items-center justify-between px-10 shrink-0 z-50 ${theme === 'dark' ? 'border-white/5 shadow-2xl' : 'border-slate-200 shadow-xl'}`}>
        <div className="flex items-center gap-5">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl blur opacity-40 group-hover:opacity-100 transition duration-1000"></div>
            <div className="relative w-11 h-11 rounded-xl bg-[#0f172a] border border-white/10 flex items-center justify-center font-black text-xl text-white">
              G
            </div>
          </div>
          <div>
            <h1 className={`text-xl font-extrabold tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              Gemini Studio <span className="text-indigo-500">Pro</span>
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 bg-black/10 dark:bg-white/5 p-1 rounded-full border border-white/5">
            <button onClick={() => fileInputRef.current?.click()} className="p-2.5 rounded-full transition-all hover:bg-white/10 text-slate-400 hover:text-white" title="استيراد"><ImportIcon /></button>
            <input type="file" ref={fileInputRef} onChange={importWorkspace} accept=".json" className="hidden" />
            <button onClick={exportWorkspace} disabled={nodes.length === 0} className="p-2.5 rounded-full transition-all hover:bg-white/10 text-slate-400 hover:text-white disabled:opacity-20" title="تصدير"><ExportIcon /></button>
          </div>
          <button onClick={toggleTheme} className="p-3 rounded-xl transition-all border border-white/10 hover:bg-white/5">
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
          <div className="relative">
            <button onClick={() => setShowAddMenu(!showAddMenu)} className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold transition-all shadow-xl shadow-indigo-600/30 text-white">
              <PlusIcon />
              <span>مهمة جديدة</span>
            </button>
            {showAddMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowAddMenu(false)}></div>
                <div className={`absolute left-0 mt-4 w-72 glass-panel rounded-3xl border shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-4 ${theme === 'dark' ? 'border-white/10' : 'border-slate-200'}`}>
                   {[
                    { id: NodeType.ARTICLE, icon: <ArticleIcon />, color: 'rose', label: 'كاتب المقالات', desc: 'GEO & SEO مخصص' },
                    { id: NodeType.CHAT, icon: <ChatIcon />, color: 'blue', label: 'الدردشة', desc: 'توليد إبداعي' },
                    { id: NodeType.RESEARCH, icon: <SearchIcon />, color: 'emerald', label: 'الباحث', desc: 'بحث حي مدعوم بمصادر' },
                    { id: NodeType.DETECTOR, icon: <ScanIcon />, color: 'amber', label: 'الفاحص', desc: 'كشف AI وإحصائيات' },
                    { id: NodeType.IMAGE, icon: <ImageIcon />, color: 'purple', label: 'المصمم', desc: 'توليد صور فنية' }
                   ].map((item) => (
                    <button key={item.id} onClick={() => addNode(item.id)} className="w-full flex items-center gap-4 px-4 py-3 rounded-2xl transition-all hover:bg-white/10 group mb-1 text-right">
                      <div className={`p-2 rounded-xl bg-${item.color}-500/10 text-${item.color}-500 group-hover:scale-110 transition-transform`}>{item.icon}</div>
                      <div className="flex flex-col">
                        <span className="text-sm font-bold">{item.label}</span>
                        <span className="text-[10px] text-slate-500">{item.desc}</span>
                      </div>
                    </button>
                   ))}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Workspace Area */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Sidebar for Node List */}
        <aside className={`w-80 border-l shrink-0 flex flex-col transition-all overflow-hidden relative z-30 ${theme === 'dark' ? 'border-white/5 bg-black/20' : 'border-slate-200 bg-white/50'}`}>
          <div className="p-6 border-b border-white/5 flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">سجل المهام</h3>
            <span className="text-[10px] bg-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded-full font-bold">{nodes.length}</span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {nodes.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-30 gap-4">
                <PlusIcon className="w-8 h-8" />
                <p className="text-[10px] font-bold uppercase tracking-widest leading-loose">لا توجد مهام نشطة<br/>ابدأ بإضافة واحدة</p>
              </div>
            ) : (
              nodes.map(node => (
                <button
                  key={node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  className={`w-full text-right p-4 rounded-2xl border transition-all relative group overflow-hidden ${
                    selectedNodeId === node.id 
                    ? 'bg-indigo-600/10 border-indigo-500/50 shadow-lg' 
                    : 'bg-white/5 border-transparent hover:bg-white/10'
                  }`}
                >
                  {selectedNodeId === node.id && (
                    <div className="absolute top-0 right-0 w-1 h-full bg-indigo-500"></div>
                  )}
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${
                      node.type === NodeType.CHAT ? 'bg-blue-500/10 text-blue-400' :
                      node.type === NodeType.RESEARCH ? 'bg-emerald-500/10 text-emerald-400' :
                      node.type === NodeType.ARTICLE ? 'bg-rose-500/10 text-rose-400' :
                      node.type === NodeType.IMAGE ? 'bg-purple-500/10 text-purple-400' : 'bg-amber-500/10 text-amber-400'
                    }`}>
                      {node.type === NodeType.CHAT && <ChatIcon className="w-4 h-4" />}
                      {node.type === NodeType.RESEARCH && <SearchIcon className="w-4 h-4" />}
                      {node.type === NodeType.ARTICLE && <ArticleIcon className="w-4 h-4" />}
                      {node.type === NodeType.IMAGE && <ImageIcon className="w-4 h-4" />}
                      {node.type === NodeType.DETECTOR && <ScanIcon className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                          {node.type === NodeType.ARTICLE ? 'كاتب مقالات' : node.type}
                        </span>
                        {node.status === 'loading' && (
                          <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></div>
                        )}
                      </div>
                      <h4 className={`text-xs font-bold truncate ${selectedNodeId === node.id ? 'text-indigo-400' : 'text-slate-300'}`}>
                        {node.type === NodeType.ARTICLE ? (node.metadata?.articleTitle || 'مقال جديد') : (node.content ? node.content.slice(0, 30) + '...' : 'مهمة فارغة')}
                      </h4>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Main Stage */}
        <main className="flex-1 overflow-y-auto p-10 relative custom-scrollbar">
          {selectedNode ? (
            <div className="max-w-6xl mx-auto h-full flex flex-col">
              <WorkspaceNodeCard
                node={selectedNode}
                onUpdate={updateNode}
                onDelete={deleteNode}
                theme={theme}
                isFocused={true}
              />
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto space-y-10 animate-in fade-in zoom-in duration-700">
              <div className="relative group">
                <div className="absolute inset-0 bg-indigo-500 blur-[80px] rounded-full opacity-20 group-hover:opacity-40 transition-opacity"></div>
                <div className={`relative w-32 h-32 rounded-[40px] border-2 border-dashed flex items-center justify-center ${theme === 'dark' ? 'bg-slate-900/50 border-white/10' : 'bg-white border-slate-200 shadow-xl'}`}>
                  <PlusIcon className="w-14 h-14 opacity-20" />
                </div>
              </div>
              <div className="space-y-4">
                <h2 className="text-4xl font-black tracking-tight">مرحباً بك في الاستوديو</h2>
                <p className="text-lg leading-relaxed font-medium text-slate-500">
                  قم باختيار مهمة من القائمة الجانبية أو أضف مهمة جديدة للبدء.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
      
      {/* Footer */}
      <footer className={`h-12 border-t glass-panel flex items-center justify-between px-10 text-[10px] uppercase tracking-[0.25em] font-black shrink-0 z-50 ${theme === 'dark' ? 'border-white/5 bg-black/60 text-slate-500' : 'border-slate-200 bg-white/80 text-slate-400'}`}>
        <div className="flex items-center gap-8">
          <span className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            نظام Gemini-3 نشط
          </span>
          <span className="opacity-20">|</span>
          <span className="flex items-center gap-2">
             <div className={`w-1.5 h-1.5 rounded-full ${lastSaved ? 'bg-indigo-500' : 'bg-slate-700'}`}></div>
             {lastSaved ? `حفظ تلقائي: ${lastSaved}` : 'جاري المزامنة...'}
          </span>
        </div>
        <div className="flex items-center gap-6">
          <span>{selectedNodeId ? `معاينة المهمة: ${selectedNodeId}` : 'لا يوجد تركيز'}</span>
          <span className="opacity-20">|</span>
          <span>© 2025 PRO STUDIO</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
