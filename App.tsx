
import React, { useState, createContext, useContext } from 'react';
import { ViewState, Language, CalculatorPrefill } from './types';
import { translations } from './translations';
import Sidebar from './components/Sidebar';
import MarketDashboard from './components/MarketDashboard';
import SelectionWizard from './components/SelectionWizard';
import ProfitCalculator from './components/ProfitCalculator';

interface LangContextType {
  lang: Language;
  t: any;
  setLang: (l: Language) => void;
  currentView: ViewState;
  setView: (v: ViewState) => void;
  prefillCalculator: (data: CalculatorPrefill) => void;
  prefillData: CalculatorPrefill | null;
  clearPrefill: () => void;
}

const LangContext = createContext<LangContextType | undefined>(undefined);

export const useTranslation = () => {
  const context = useContext(LangContext);
  if (!context) throw new Error("useTranslation must be used within LangProvider");
  return context;
};

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.Dashboard);
  const [lang, setLang] = useState<Language>(Language.ZH);
  const [prefillData, setPrefillData] = useState<CalculatorPrefill | null>(null);

  const t = translations[lang];
  const isRTL = lang === Language.AR;

  const prefillCalculator = (data: CalculatorPrefill) => {
    setPrefillData(data);
    setCurrentView(ViewState.Calculator);
  };

  const clearPrefill = () => setPrefillData(null);

  const renderView = () => {
    switch (currentView) {
      case ViewState.Dashboard:
        return <MarketDashboard />;
      case ViewState.Wizard:
        return <SelectionWizard />;
      case ViewState.Calculator:
        return <ProfitCalculator />;
      default:
        return <MarketDashboard />;
    }
  };

  return (
    <LangContext.Provider value={{ 
      lang, t, setLang, 
      currentView, setView: setCurrentView, 
      prefillCalculator, prefillData, clearPrefill 
    }}>
      <div className={`flex h-screen bg-slate-50 overflow-hidden text-slate-900 ${isRTL ? 'font-sans' : 'font-sans'}`} dir={isRTL ? 'rtl' : 'ltr'}>
        <Sidebar currentView={currentView} setView={setCurrentView} />
        
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Mobile Header */}
          <div className="md:hidden bg-yellow-400 p-4 flex items-center justify-between shadow-sm">
            <div className="flex items-center space-x-2 space-x-reverse">
              <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center font-bold text-yellow-400">N</div>
              <span className="font-black text-xl italic tracking-tighter uppercase">noon</span>
            </div>
            <div className="flex space-x-2 space-x-reverse">
              <select 
                className="bg-black text-white px-2 py-1 rounded text-[10px] font-bold outline-none"
                value={lang}
                onChange={(e) => setLang(e.target.value as Language)}
              >
                <option value={Language.ZH}>中文</option>
                <option value={Language.EN}>EN</option>
                <option value={Language.AR}>AR</option>
              </select>
              <select 
                className="bg-black text-white px-2 py-1 rounded text-[10px] font-bold outline-none"
                value={currentView}
                onChange={(e) => setCurrentView(e.target.value as ViewState)}
              >
                <option value={ViewState.Dashboard}>{t.menu.overview}</option>
                <option value={ViewState.Wizard}>{t.menu.expert}</option>
                <option value={ViewState.Calculator}>{t.menu.profit}</option>
              </select>
            </div>
          </div>

          {/* Desktop Header Content */}
          <div className="p-4 md:p-8 flex-1 overflow-y-auto">
            <header className="mb-8 hidden md:flex justify-between items-center">
              <div>
                <h1 className="text-2xl md:text-3xl font-black text-slate-900 flex items-center">
                  {t.workspace}
                  <span className={`mx-3 text-xs bg-slate-900 text-yellow-400 px-2 py-1 rounded-sm tracking-widest font-bold`}>
                    {t.expertTitle}
                  </span>
                </h1>
                <p className="text-slate-500 text-sm mt-1 font-medium">{t.tagline}</p>
              </div>
              
              <div className="flex items-center space-x-6 space-x-reverse">
                <select 
                  className="bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-sm font-bold focus:ring-2 focus:ring-yellow-400 outline-none cursor-pointer"
                  value={lang}
                  onChange={(e) => setLang(e.target.value as Language)}
                >
                  <option value={Language.ZH}>简体中文</option>
                  <option value={Language.EN}>English</option>
                  <option value={Language.AR}>العربية</option>
                </select>
                <div className="text-right rtl:text-left">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t.exchangeRate}</p>
                  <p className="text-sm font-black">1 AED ≈ 1.95 CNY</p>
                </div>
                <div className="h-10 w-[1px] bg-slate-200"></div>
                <div className="flex items-center bg-white px-4 py-2 rounded-full border border-slate-200 shadow-sm">
                  <span className={`flex h-2 w-2 rounded-full bg-green-500 ${isRTL ? 'ml-2' : 'mr-2'} animate-pulse`}></span>
                  <span className="text-xs font-bold text-slate-600 uppercase">{t.activeCluster}</span>
                </div>
              </div>
            </header>

            <div className="max-w-7xl mx-auto">
              {renderView()}
            </div>
          </div>
        </main>
      </div>
    </LangContext.Provider>
  );
};

export default App;
