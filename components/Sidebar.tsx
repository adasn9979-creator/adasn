
import React from 'react';
import { ViewState, Language } from '../types';
import { useTranslation } from '../App';

interface SidebarProps {
  currentView: ViewState;
  setView: (view: ViewState) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, setView }) => {
  const { t, lang } = useTranslation();
  const isRTL = lang === Language.AR;

  const menuItems = [
    { id: ViewState.Dashboard, label: t.menu.overview, icon: '📊' },
    { id: ViewState.Wizard, label: t.menu.expert, icon: '🤖' },
    { id: ViewState.Calculator, label: t.menu.profit, icon: '🧮' },
  ];

  const expertTip = lang === Language.ZH 
    ? '"专注于 FBN (由 Noon 配送) 以获得 Express 标志。这是阿联酋成交的第一驱动力。"'
    : lang === Language.AR 
    ? '"ركز على FBN (التوصيل من قبل نون) للحصول على شارة Express. إنه المحرك الأول للتحويل في الإمارات."'
    : '"Focus on FBN (Fulfilled by Noon) to get the Express badge. It\'s the #1 conversion driver in UAE."';

  return (
    <aside className="w-64 bg-slate-900 text-white flex flex-col hidden md:flex">
      <div className="p-6 bg-yellow-400">
        <div className="flex items-center space-x-2 space-x-reverse">
          <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center font-bold text-yellow-400">N</div>
          <span className="text-black font-black text-xl italic uppercase tracking-tighter">noon</span>
          <span className="text-black text-[10px] font-bold border border-black px-1 rounded">OPS</span>
        </div>
      </div>
      
      <nav className="flex-1 py-6 px-4">
        <ul className="space-y-2">
          {menuItems.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => setView(item.id)}
                className={`w-full flex items-center space-x-3 space-x-reverse px-4 py-3 rounded-lg transition-all ${
                  currentView === item.id
                    ? 'bg-yellow-400 text-black font-semibold'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="p-6 border-t border-slate-800">
        <div className="bg-slate-800 p-4 rounded-lg">
          <p className="text-[10px] text-slate-400 uppercase font-bold mb-2">Expert Tip</p>
          <p className="text-xs text-slate-300 italic leading-relaxed">{expertTip}</p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
