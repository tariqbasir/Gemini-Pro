
import React, { useState, useEffect, useRef } from 'react';
import { WorkspaceNode, NodeType, DetectionResult } from '../types';
import { ChatIcon, SearchIcon, ImageIcon, TrashIcon, PlusIcon, ScanIcon, ArticleIcon, GoogleDocsIcon, DownloadIcon } from './Icons';
import * as gemini from '../services/gemini';

interface Props {
  node: WorkspaceNode;
  onUpdate: (id: string, updates: Partial<WorkspaceNode>) => void;
  onDelete: (id: string) => void;
  theme: 'dark' | 'light';
  isFocused?: boolean;
}

const WorkspaceNodeCard: React.FC<Props> = ({ node, onUpdate, onDelete, theme, isFocused = false }) => {
  const [input, setInput] = useState(node.content);
  const [imgFormat, setImgFormat] = useState<'png' | 'jpeg' | 'webp'>('png');
  
  // Article specific state
  const [artTitle, setArtTitle] = useState(node.metadata?.articleTitle || '');
  const [focusKw, setFocusKw] = useState(node.metadata?.focusKeyword || '');
  const [relatedKw, setRelatedKw] = useState(node.metadata?.relatedKeyword || '');
  const [style, setStyle] = useState(node.metadata?.writingStyle || 'إعلامي');
  const [wCount, setWCount] = useState(node.metadata?.wordCount || 1000);

  useEffect(() => {
    setInput(node.content);
    if (node.type === NodeType.ARTICLE) {
      setArtTitle(node.metadata?.articleTitle || '');
      setFocusKw(node.metadata?.focusKeyword || '');
      setRelatedKw(node.metadata?.relatedKeyword || '');
      setStyle(node.metadata?.writingStyle || 'إعلامي');
      setWCount(node.metadata?.wordCount || 1000);
    }
  }, [node.id, node.content, node.metadata]);

  const handleExecute = async () => {
    if (node.type !== NodeType.ARTICLE && !input.trim()) return;
    if (node.type === NodeType.ARTICLE && !artTitle.trim()) return;

    onUpdate(node.id, { 
      status: 'loading', 
      content: input,
      metadata: node.type === NodeType.ARTICLE ? {
        articleTitle: artTitle,
        focusKeyword: focusKw,
        relatedKeyword: relatedKw,
        writingStyle: style,
        wordCount: wCount
      } : undefined
    });

    try {
      let result: any;
      if (node.type === NodeType.CHAT) result = await gemini.generateText(input);
      else if (node.type === NodeType.RESEARCH) result = await gemini.generateGroundedResearch(input);
      else if (node.type === NodeType.IMAGE) result = await gemini.generateImage(input);
      else if (node.type === NodeType.DETECTOR) result = await gemini.checkAIContent(input);
      else if (node.type === NodeType.ARTICLE) {
        result = await gemini.generateArticle(artTitle, focusKw, relatedKw, style, wCount);
      }
      onUpdate(node.id, { output: result, status: 'success' });
    } catch (error) {
      onUpdate(node.id, { status: 'error', output: 'عذراً، واجه النظام تداخلاً عصبياً. يرجى المحاولة مرة أخرى.' });
    }
  };

  const exportToGoogleDocs = () => {
    if (!node.output || !node.output.text) return;
    
    // Create an HTML wrapper that Google Docs recognizes for formatting
    const content = node.output.text;
    const title = node.metadata?.articleTitle || "المقال المولد";
    
    // Simple markdown-to-html conversion for the export blob
    let htmlContent = content
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/\*\*(.*)\*\*/gim, '<b>$1</b>')
      .replace(/^\* (.*$)/gim, '<li>$1</li>')
      .replace(/\n/gim, '<br>');

    const fullHtml = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>${title}</title><style>body { font-family: 'Arial', sans-serif; direction: rtl; }</style></head>
      <body>${htmlContent}</body></html>
    `;

    const blob = new Blob(['\ufeff', fullHtml], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title}.doc`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadImageWithFormat = () => {
    if (!node.output) return;
    const canvas = document.createElement('canvas');
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL(`image/${imgFormat}`);
        const link = document.createElement('a');
        link.download = `studio-generation-${node.id}.${imgFormat}`;
        link.href = dataUrl;
        link.click();
      }
    };
    img.src = node.output;
  };

  const getThemeColors = () => {
    switch (node.type) {
      case NodeType.CHAT: return { bg: 'blue', color: '#60a5fa', gradient: 'from-blue-500/20 to-transparent' };
      case NodeType.RESEARCH: return { bg: 'emerald', color: '#34d399', gradient: 'from-emerald-500/20 to-transparent' };
      case NodeType.IMAGE: return { bg: 'purple', color: '#c084fc', gradient: 'from-purple-500/20 to-transparent' };
      case NodeType.DETECTOR: return { bg: 'amber', color: '#fbbf24', gradient: 'from-amber-500/20 to-transparent' };
      case NodeType.ARTICLE: return { bg: 'rose', color: '#fb7185', gradient: 'from-rose-500/20 to-transparent' };
      default: return { bg: 'indigo', color: '#818cf8', gradient: 'from-indigo-500/20 to-transparent' };
    }
  };

  const colors = getThemeColors();

  return (
    <div className={`glass-panel card-glow rounded-[40px] flex flex-col min-h-full border transition-all duration-700 group/card relative text-right shadow-2xl ${theme === 'dark' ? 'border-white/5 bg-white/[0.01]' : 'border-slate-200 bg-white/70 shadow-slate-200/50'}`}>
      
      <div className={`absolute top-0 left-0 right-0 h-96 bg-gradient-to-b ${colors.gradient} opacity-20 pointer-events-none rounded-t-[40px]`}></div>

      <div className={`px-10 py-8 flex items-center justify-between border-b relative z-10 ${theme === 'dark' ? 'border-white/5' : 'border-slate-100'}`}>
        <div className="flex items-center gap-6">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border shadow-2xl transition-all group-hover/card:scale-105 ${theme === 'dark' ? 'bg-slate-900/90 border-white/10' : 'bg-white border-slate-200'}`}>
            {node.type === NodeType.CHAT && <ChatIcon className="w-7 h-7" style={{color: colors.color}} />}
            {node.type === NodeType.RESEARCH && <SearchIcon className="w-7 h-7" style={{color: colors.color}} />}
            {node.type === NodeType.IMAGE && <ImageIcon className="w-7 h-7" style={{color: colors.color}} />}
            {node.type === NodeType.DETECTOR && <ScanIcon className="w-7 h-7" style={{color: colors.color}} />}
            {node.type === NodeType.ARTICLE && <ArticleIcon className="w-7 h-7" style={{color: colors.color}} />}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40">المهمة النشطة</span>
              <span className={`w-1.5 h-1.5 rounded-full ${node.status === 'success' ? 'bg-emerald-500' : 'bg-indigo-500 animate-ping'}`}></span>
            </div>
            <h2 className="text-2xl font-black tracking-tight">
                {node.type === NodeType.CHAT ? 'مساعد الدردشة الإبداعي' : 
                 node.type === NodeType.RESEARCH ? 'الباحث الاستقصائي' : 
                 node.type === NodeType.IMAGE ? 'مصمم الصور العصبي' : 
                 node.type === NodeType.ARTICLE ? 'كاتب المقالات المحترف' : 'فاحص المقالات الذكي'}
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {node.type === NodeType.ARTICLE && node.status === 'success' && (
            <button 
              onClick={exportToGoogleDocs}
              className="flex items-center gap-3 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-bold transition-all shadow-xl shadow-blue-600/20 active:scale-95"
              title="تصدير لمحرّر مستندات جوجل"
            >
              <GoogleDocsIcon className="w-5 h-5" />
              <span className="text-xs">تصدير لـ Docs</span>
            </button>
          )}
          <button 
            onClick={() => onDelete(node.id)}
            className="p-3.5 rounded-2xl transition-all hover:bg-red-500/10 text-slate-500 hover:text-red-500 active:scale-90"
          >
            <TrashIcon className="w-6 h-6" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-white/5 relative z-10 overflow-hidden">
        
        {/* Input Column */}
        <div className="w-full lg:w-[450px] flex flex-col p-8 space-y-6 shrink-0 bg-black/5 overflow-y-auto custom-scrollbar">
          {node.type === NodeType.ARTICLE ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">عنوان المقال</label>
                <input 
                  type="text" 
                  value={artTitle} 
                  onChange={(e) => setArtTitle(e.target.value)}
                  placeholder="مثلاً: دليل العمل الحر في 2025"
                  className={`w-full p-4 rounded-xl border-2 font-bold text-sm focus:outline-none focus:ring-4 focus:ring-rose-500/10 transition-all ${theme === 'dark' ? 'bg-[#0f172a] border-white/5' : 'bg-white border-slate-100'}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">الكلمة المفتاحية (Focus)</label>
                  <input 
                    type="text" 
                    value={focusKw} 
                    onChange={(e) => setFocusKw(e.target.value)}
                    className={`w-full p-4 rounded-xl border-2 font-bold text-sm ${theme === 'dark' ? 'bg-[#0f172a] border-white/5' : 'bg-white border-slate-100'}`}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">الكلمة الثانوية (Related)</label>
                  <input 
                    type="text" 
                    value={relatedKw} 
                    onChange={(e) => setRelatedKw(e.target.value)}
                    className={`w-full p-4 rounded-xl border-2 font-bold text-sm ${theme === 'dark' ? 'bg-[#0f172a] border-white/5' : 'bg-white border-slate-100'}`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">أسلوب الكتابة</label>
                  <select 
                    value={style} 
                    onChange={(e) => setStyle(e.target.value)}
                    className={`w-full p-4 rounded-xl border-2 font-bold text-sm ${theme === 'dark' ? 'bg-[#0f172a] border-white/5 text-white' : 'bg-white border-slate-100'}`}
                  >
                    <option>إعلامي</option>
                    <option>إقناعي</option>
                    <option>تقني عميق</option>
                    <option>قصصي</option>
                    <option>مبسط للمبتدئين</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">عدد الكلمات: {wCount}</label>
                  <input 
                    type="range" min="500" max="2500" step="100" 
                    value={wCount} onChange={(e) => setWCount(Number(e.target.value))}
                    className="w-full accent-rose-500 h-10"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-2">مساحة التعليمات</label>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) && handleExecute()}
                placeholder="صف ما تريد القيام به..."
                className={`w-full border-2 rounded-[28px] p-6 text-sm font-bold focus:outline-none focus:ring-8 focus:ring-indigo-500/10 transition-all resize-none h-64 leading-relaxed text-right ${theme === 'dark' ? 'bg-[#0f172a]/80 border-white/5 text-slate-100' : 'bg-white border-slate-100'}`}
                dir="rtl"
              />
            </div>
          )}

          <button
            onClick={handleExecute}
            disabled={node.status === 'loading'}
            className={`group relative overflow-hidden w-full py-5 rounded-2xl font-black text-xs uppercase tracking-[0.25em] transition-all flex items-center justify-center gap-4 ${
              node.status === 'loading' 
                ? 'bg-slate-800 text-slate-500' 
                : `${node.type === NodeType.ARTICLE ? 'bg-rose-600' : 'bg-indigo-600'} text-white shadow-2xl active:scale-95`
            }`}
          >
            {node.status === 'loading' ? (
              <div className="flex items-center gap-4 animate-pulse">
                <div className="w-5 h-5 border-2 border-white/10 border-t-white rounded-full animate-spin"></div>
                <span>Neural Synthesis...</span>
              </div>
            ) : (
              <>
                <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-white/0 via-white/5 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                <span>{node.type === NodeType.ARTICLE ? 'توليد المقالة المخصصة' : 'توليد النتيجة'}</span>
                <PlusIcon className="w-5 h-5 rotate-45" />
              </>
            )}
          </button>
        </div>

        {/* Output Column */}
        <div className="flex-1 overflow-y-auto p-10 custom-scrollbar relative">
          {node.status === 'idle' && (
            <div className="h-full flex flex-col items-center justify-center text-center opacity-30 gap-8">
              <div className={`w-20 h-20 rounded-full border-4 border-dashed ${node.type === NodeType.ARTICLE ? 'border-rose-500/30' : 'border-indigo-500/30'} flex items-center justify-center animate-[spin_20s_linear_infinite]`}>
                 <div className={`w-4 h-4 ${node.type === NodeType.ARTICLE ? 'bg-rose-500' : 'bg-indigo-500'} rounded-full animate-ping`}></div>
              </div>
              <h3 className="text-sm font-black uppercase tracking-[0.4em]">Awaiting Neural Synthesis</h3>
            </div>
          )}

          {node.status === 'loading' && (
             <div className="space-y-10 pt-10">
                <div className="flex items-center gap-4 animate-pulse">
                  <div className="w-12 h-12 bg-white/5 rounded-2xl"></div>
                  <div className="h-4 bg-white/5 rounded-full w-48"></div>
                </div>
                <div className="space-y-4">
                  <div className="h-4 bg-white/5 rounded-full w-full animate-pulse"></div>
                  <div className="h-4 bg-white/5 rounded-full w-11/12 animate-pulse delay-75"></div>
                  <div className="h-4 bg-white/5 rounded-full w-4/5 animate-pulse delay-150"></div>
                </div>
             </div>
          )}

          {node.status === 'success' && node.output && (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-1000 pb-20">
              
              {(node.type === NodeType.CHAT || node.type === NodeType.ARTICLE) && (
                <div className={`text-lg leading-[2] whitespace-pre-wrap font-medium text-right prose prose-invert max-w-none ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>
                  <div className="space-y-4">
                    {(node.type === NodeType.ARTICLE ? node.output.text : node.output).split('\n').map((line: string, i: number) => {
                      if (line.startsWith('# ')) return <h1 key={i} className="text-4xl font-black mb-6 mt-10 text-indigo-500">{line.replace('# ', '')}</h1>;
                      if (line.startsWith('## ')) return <h2 key={i} className="text-2xl font-black mb-4 mt-8 border-b border-white/10 pb-2">{line.replace('## ', '')}</h2>;
                      if (line.startsWith('### ')) return <h3 key={i} className="text-xl font-bold mb-3 mt-6 text-slate-400">{line.replace('### ', '')}</h3>;
                      if (line.trim().startsWith('* ') || line.trim().startsWith('- ')) return <li key={i} className="mr-6 mb-2">{line.replace(/^[*|-]\s/, '')}</li>;
                      if (line.includes('|') && line.includes('-')) return null;
                      if (line.trim() === '') return <br key={i} />;
                      
                      const parts = line.split(/(\*\*.*?\*\*)/g);
                      return (
                        <p key={i} className="mb-4">
                          {parts.map((part, pi) => 
                            part.startsWith('**') && part.endsWith('**') 
                              ? <strong key={pi} className="text-indigo-400">{part.slice(2, -2)}</strong> 
                              : part
                          )}
                        </p>
                      );
                    })}
                  </div>
                </div>
              )}

              {node.type === NodeType.IMAGE && (
                <div className="space-y-8">
                  <div className={`rounded-[48px] overflow-hidden border-4 shadow-2xl relative group ${theme === 'dark' ? 'border-white/5 bg-slate-950' : 'border-white shadow-slate-200/50'}`}>
                    <img src={node.output} className="w-full h-auto" />
                  </div>
                  
                  <div className={`p-8 rounded-3xl border-2 flex flex-col md:flex-row items-center justify-between gap-6 ${theme === 'dark' ? 'bg-white/5 border-white/5' : 'bg-slate-50 border-slate-100'}`}>
                    <div className="flex flex-col gap-2 text-right">
                      <span className="text-[10px] font-black uppercase tracking-widest opacity-40">اختر الصيغة المفضلة</span>
                      <div className="flex gap-2">
                        {['png', 'jpeg', 'webp'].map((f) => (
                          <button
                            key={f}
                            onClick={() => setImgFormat(f as any)}
                            className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${imgFormat === f ? 'bg-purple-600 text-white shadow-lg' : 'bg-white/5 hover:bg-white/10'}`}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button 
                      onClick={downloadImageWithFormat}
                      className="flex items-center gap-4 px-10 py-4 bg-purple-600 hover:bg-purple-500 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-purple-600/20 active:scale-95 transition-all"
                    >
                      <DownloadIcon className="w-5 h-5" />
                      تحميل بصيغة {imgFormat}
                    </button>
                  </div>
                </div>
              )}

              {node.type === NodeType.DETECTOR && (
                <div className="space-y-10">
                  <div className="text-5xl font-black text-indigo-500">{(node.output as DetectionResult).aiProbability}%</div>
                  <div className="text-slate-400 italic">{(node.output as DetectionResult).reasoning}</div>
                </div>
              )}

              {node.type === NodeType.RESEARCH && (
                <div className="space-y-6">
                  <div className="text-lg leading-[2]">{node.output.text}</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WorkspaceNodeCard;
