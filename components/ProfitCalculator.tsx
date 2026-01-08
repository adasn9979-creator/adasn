
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { CalculationResult, Language } from '../types';
import { useTranslation } from '../App';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';

type FBNTier = 'Small Envelope' | 'Standard Envelope' | 'Large Envelope' | 'Standard Parcel' | 'Oversize' | 'Super Oversize' | 'Heavy';
type Currency = 'AED' | 'CNY';

const AED_TO_CNY = 1.95;

const ProfitCalculator: React.FC = () => {
  const { t, lang, prefillData, clearPrefill } = useTranslation();
  
  // 核心输入状态
  const [sellingPrice, setSellingPrice] = useState<number>(48.00);
  const [costPrice, setCostPrice] = useState<number>(15);
  const [costCurrency, setCostCurrency] = useState<Currency>('CNY');
  
  // 物流规格
  const [weightG, setWeightG] = useState<number>(550); 
  const [length, setLength] = useState<number>(25);    
  const [width, setWidth] = useState<number>(18);
  const [height, setHeight] = useState<number>(10);
  
  // 运营变量
  const [bundleUnits, setBundleUnits] = useState<number>(1);
  const [adAcos, setAdAcos] = useState<number>(15);
  const [noonPrepFee, setNoonPrepFee] = useState<number>(2.0); 
  const [noonCommissionRate, setNoonCommissionRate] = useState<number>(15);
  const [isCrossBorder, setIsCrossBorder] = useState<boolean>(true);
  const [storageDays, setStorageDays] = useState<number>(30);
  const [returnRate, setReturnRate] = useState<number>(5);

  // 目标利润逆推
  const [targetMarginPercent, setTargetMarginPercent] = useState<number>(20);
  const [suggestedPrice, setSuggestedPrice] = useState<number>(0);

  // 类目搜索与联动逻辑
  const [categorySearch, setCategorySearch] = useState<string>('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 展平类目库供搜索使用
  const flatCategories = useMemo(() => {
    const list: { name: string; rate: number; fullPath: string }[] = [];
    Object.entries(t.detailedCategories).forEach(([group, items]: [string, any]) => {
      items.forEach((item: any) => {
        list.push({
          name: item.name,
          rate: item.rate,
          fullPath: `${group} > ${item.name}`
        });
      });
    });
    return list;
  }, [t.detailedCategories]);

  const filteredCategories = useMemo(() => {
    if (!categorySearch) return flatCategories.slice(0, 50);
    return flatCategories.filter(c => 
      c.fullPath.toLowerCase().includes(categorySearch.toLowerCase())
    ).slice(0, 50);
  }, [categorySearch, flatCategories]);

  // 处理类目选择
  const handleSelectCategory = (cat: { name: string; rate: number; fullPath: string }) => {
    setCategorySearch(cat.fullPath);
    setNoonCommissionRate(cat.rate);
    setIsDropdownOpen(false);
  };

  // 点击外部关闭下拉框
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 接收 Wizard 传递的数据
  useEffect(() => {
    if (prefillData) {
      setSellingPrice(prefillData.sellingPrice || 48);
      setLength(prefillData.length || 25);
      setWidth(prefillData.width || 18);
      setHeight(prefillData.height || 10);
      setWeightG(prefillData.weightG || 550);
      setNoonCommissionRate(prefillData.commissionRate || 15);
      setCategorySearch(prefillData.categoryName || "");
      clearPrefill();
    }
  }, [prefillData, clearPrefill]);

  // FBN 费率矩阵
  const fbnTierMatrix = useMemo(() => [
      { name: 'Small Envelope', maxL: 20, maxMed: 15, maxMin: 1, pkgG: 20, maxKg: 0.1, baseFee: 6.5 },
      { name: 'Standard Envelope', maxL: 33, maxMed: 23, maxMin: 2.5, pkgG: 40, maxKg: 0.5, baseFee: 7.5 },
      { name: 'Large Envelope', maxL: 33, maxMed: 23, maxMin: 5, pkgG: 40, maxKg: 1.0, baseFee: 8.5 },
      { name: 'Standard Parcel', maxL: 45, maxMed: 34, maxMin: 26, pkgG: 100, maxKg: 12.0, baseFee: 9.0 },
      { name: 'Oversize', maxL: 130, maxMed: 34, maxMin: 26, pkgG: 240, maxKg: 30.0, baseFee: 25.0 }
  ], []);

  const [detectedTier, setDetectedTier] = useState<string>('Standard Parcel');
  const [volumetricWeightG, setVolumetricWeightG] = useState<number>(0);
  const [billWeightG, setBillWeightG] = useState<number>(0);
  const [result, setResult] = useState<CalculationResult | null>(null);

  useEffect(() => {
    // 1. 计算抛重
    const volWeight = (length * width * height) / 5; 
    setVolumetricWeightG(volWeight);

    // 2. 确定计费重
    const maxWeight = Math.max(weightG, volWeight);
    const roundedBillWeight = Math.ceil(maxWeight / 50) * 50; 
    setBillWeightG(roundedBillWeight);

    // 3. 匹配 FBN 等级
    const sortedDims = [length, width, height].sort((a, b) => b - a);
    const [dimLongest, dimMedian, dimShortest] = sortedDims;
    let tierName = 'Heavy';
    let baseFee = 35.0;

    for (const m of fbnTierMatrix) {
      if (dimLongest <= m.maxL && dimMedian <= m.maxMed && dimShortest <= m.maxMin && (maxWeight/1000) <= m.maxKg) {
        tierName = m.name;
        baseFee = m.baseFee;
        break;
      }
    }
    setDetectedTier(tierName);

    // 4. 详细费用计算
    const costInAED = costCurrency === 'CNY' ? costPrice / AED_TO_CNY : costPrice;
    const duty = isCrossBorder ? (costInAED * 0.05) : 0;
    const headhaulPerUnit = 2.5;
    const commission = sellingPrice * (noonCommissionRate / 100);
    
    let fulfillmentFee = baseFee;
    const shipWeightKg = roundedBillWeight / 1000;
    if (tierName === 'Standard Parcel' && shipWeightKg > 0.5) {
        fulfillmentFee = 9 + Math.ceil((shipWeightKg - 0.5) / 0.5) * 1.5;
    }

    const volCbm = (length * width * height) / 1000000;
    const volCuft = volCbm * 35.3147;
    const storageFee = volCuft * 2.5 * (storageDays / 30);
    const adCost = sellingPrice * (adAcos / 100);
    const returnCost = sellingPrice * (returnRate / 100);
    const salesVat = sellingPrice * 0.05;
    const feeVat = (fulfillmentFee + storageFee + noonPrepFee) * 0.05;
    const totalVat = salesVat + feeVat;

    const totalCosts = costInAED + duty + headhaulPerUnit + fulfillmentFee + commission + storageFee + adCost + returnCost + totalVat + noonPrepFee;
    const net = sellingPrice - totalCosts;

    setResult({
      sellingPrice,
      costPrice: costInAED + duty + headhaulPerUnit,
      noonCommission: commission,
      fulfillmentFee,
      headhaulCost: headhaulPerUnit,
      storageFee,
      vat: totalVat,
      netProfit: net,
      margin: (net / sellingPrice) * 100,
      chargeableWeight: shipWeightKg,
      adSpend: adCost,
      returnLoss: returnCost,
      breakEvenPrice: (costInAED + duty + headhaulPerUnit + fulfillmentFee + storageFee + feeVat + noonPrepFee) / (1 - (noonCommissionRate/100 + adAcos/100 + returnRate/100 + 0.05)),
      roi: (net / (costInAED + duty + headhaulPerUnit + noonPrepFee)) * 100,
      totalFixedCosts: 0, 
      percentageCosts: 0 
    });

    const targetPrice = (costInAED + duty + headhaulPerUnit + fulfillmentFee + storageFee + feeVat + noonPrepFee) / (1 - (noonCommissionRate/100 + adAcos/100 + returnRate/100 + 0.05 + targetMarginPercent/100));
    setSuggestedPrice(targetPrice);

  }, [length, width, height, weightG, sellingPrice, costPrice, costCurrency, adAcos, noonCommissionRate, isCrossBorder, noonPrepFee, storageDays, returnRate, fbnTierMatrix, targetMarginPercent]);

  const chartData = useMemo(() => {
    if (!result) return [];
    const labels = t.calculator.chartLabels;
    return [
      { name: labels.purchase, value: result.costPrice, color: '#94a3b8' },
      { name: labels.fulfillment, value: result.fulfillmentFee, color: '#3b82f6' },
      { name: labels.storage, value: result.storageFee, color: '#6366f1' },
      { name: labels.commission, value: result.noonCommission, color: '#fbbf24' },
      { name: labels.vat, value: result.vat, color: '#d97706' },
      { name: labels.marketing, value: result.adSpend + result.returnLoss, color: '#f87171' },
      { name: labels.net, value: Math.max(0, result.netProfit), color: '#10b981' }
    ];
  }, [result, t.calculator.chartLabels]);

  return (
    <div className="max-w-7xl mx-auto pb-12 animate-in fade-in duration-500">
      <div className="flex flex-col xl:flex-row gap-10">
        
        {/* 左侧输入区 */}
        <div className="xl:w-1/2 space-y-8">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100 relative">
            <div className="flex justify-between items-center mb-8">
               <div className="flex items-center gap-4">
                  <div className="w-3 h-10 bg-yellow-400 rounded-full shadow-[0_0_15px_rgba(250,204,21,0.5)]"></div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">{t.calculator.title}</h2>
               </div>
               <div className="flex gap-2">
                  <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">CROSS BORDER</span>
                  <span className="bg-green-100 text-green-600 border border-green-200 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">● FBN ACTIVE</span>
               </div>
            </div>

            <div className="space-y-8">
              {/* 类目选择与价格输入 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2 relative" ref={dropdownRef}>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block px-1">
                    {t.calculator.categorySelect}
                  </label>
                  <div className="relative">
                    <input 
                      value={categorySearch}
                      onFocus={() => setIsDropdownOpen(true)}
                      onChange={(e) => {
                        setCategorySearch(e.target.value);
                        setIsDropdownOpen(true);
                      }}
                      className="w-full px-6 py-4 rounded-2xl border-2 border-slate-50 bg-slate-50 focus:border-yellow-400 outline-none font-bold text-slate-700 transition-all placeholder:text-slate-300" 
                      placeholder={t.calculator.categorySearchPlaceholder}
                    />
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none">
                      {isDropdownOpen ? '▲' : '▼'}
                    </div>
                  </div>
                  
                  {isDropdownOpen && (
                    <div className="absolute z-[100] w-full mt-2 bg-white border border-slate-100 rounded-2xl shadow-2xl max-h-64 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
                      {filteredCategories.length > 0 ? (
                        filteredCategories.map((cat, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleSelectCategory(cat)}
                            className="w-full text-left px-6 py-3 hover:bg-yellow-50 transition-colors flex justify-between items-center group"
                          >
                            <span className="text-sm font-bold text-slate-600 group-hover:text-slate-900">{cat.fullPath}</span>
                            <span className="text-[10px] font-black bg-slate-100 px-2 py-0.5 rounded text-slate-400 group-hover:bg-yellow-400 group-hover:text-black">
                              {cat.rate}%
                            </span>
                          </button>
                        ))
                      ) : (
                        <div className="px-6 py-4 text-xs text-slate-400 font-bold italic">未匹配到相关类目</div>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block px-1">{t.calculator.sellingPrice}</label>
                  <div className="relative">
                    <input 
                        type="number" 
                        value={sellingPrice} 
                        onChange={(e) => setSellingPrice(Number(e.target.value))} 
                        className="w-full px-6 py-4 rounded-2xl border-2 border-slate-50 bg-slate-50 focus:border-yellow-400 outline-none font-black text-3xl text-slate-800" 
                    />
                    <span className="absolute right-6 top-1/2 -translate-y-1/2 font-black text-slate-300">AED</span>
                  </div>
                </div>
              </div>

              {/* 物流规格卡片 */}
              <div className="bg-slate-50/80 p-8 rounded-[2rem] border border-slate-100">
                  <div className="flex justify-between items-center mb-6">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">LOGISTIC SPEC (FBN 1:5000)</p>
                    <span className="text-[10px] font-black text-indigo-600 bg-white border border-indigo-100 px-3 py-1 rounded-xl shadow-sm">{detectedTier}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-4">
                      {[
                        { l: 'L (CM)', v: length, s: setLength },
                        { l: 'W (CM)', v: width, s: setWidth },
                        { l: 'H (CM)', v: height, s: setHeight },
                        { l: 'WT (G)', v: weightG, s: setWeightG }
                      ].map((item) => (
                          <div key={item.l} className="space-y-2">
                              <label className="text-[9px] font-black text-slate-400 uppercase text-center block">{item.l}</label>
                              <input 
                                type="number" 
                                value={item.v} 
                                onChange={(e)=> item.s(Number(e.target.value))} 
                                className="w-full px-2 py-4 rounded-2xl border-2 border-white bg-white focus:border-yellow-400 text-center font-black text-slate-800 shadow-sm transition-all" 
                              />
                          </div>
                      ))}
                  </div>
                  <div className="mt-6 flex justify-between items-center px-4">
                      <div className="text-[10px] font-black text-slate-500">
                        VOL.WT: <span className="text-slate-900 ml-1">{volumetricWeightG.toFixed(0)}g</span>
                      </div>
                      <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                        BILL.WT: <span className="text-yellow-600 ml-1">{billWeightG}g</span>
                      </div>
                  </div>
              </div>

              {/* 成本、佣金比例与数量 */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-3 md:col-span-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block px-1">{t.calculator.landedCost}</label>
                  <div className="flex items-center gap-2">
                    <input 
                        type="number" 
                        value={costPrice} 
                        onChange={(e) => setCostPrice(Number(e.target.value))} 
                        className="flex-1 px-4 py-4 rounded-2xl border-2 border-slate-50 bg-slate-50 focus:border-yellow-400 outline-none font-black text-xl text-slate-800" 
                    />
                    <select 
                        value={costCurrency} 
                        onChange={(e)=>setCostCurrency(e.target.value as Currency)} 
                        className="bg-slate-900 text-white px-3 py-4 rounded-2xl font-black text-[10px] outline-none cursor-pointer"
                    >
                        <option value="CNY">RMB</option>
                        <option value="AED">AED</option>
                    </select>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block px-1">佣金比例 (%)</label>
                  <div className="relative">
                    <input 
                        type="number" 
                        value={noonCommissionRate} 
                        onChange={(e) => setNoonCommissionRate(Number(e.target.value))} 
                        className="w-full px-6 py-4 rounded-2xl border-2 border-slate-50 bg-slate-50 focus:border-yellow-400 outline-none font-black text-xl text-slate-800" 
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 font-black">%</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-center px-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.calculator.bundleUnits}</label>
                    <span className="text-[10px] font-black text-yellow-600">{bundleUnits} u</span>
                  </div>
                  <input type="range" min="1" max="12" value={bundleUnits} onChange={(e)=>setBundleUnits(Number(e.target.value))} className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-yellow-400" />
                </div>
              </div>

              {/* 营销与加工 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
                  <div className="space-y-3">
                      <div className="flex justify-between items-center px-1">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.calculator.adSpendLabel}</label>
                          <span className="text-[10px] font-black text-slate-800">{adAcos}%</span>
                      </div>
                      <input type="range" min="0" max="100" value={adAcos} onChange={(e)=>setAdAcos(Number(e.target.value))} className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-yellow-400" />
                  </div>
                  <div className="space-y-3">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block px-1">FBN PREP/加工费 (AED)</label>
                      <div className="relative">
                        <input type="number" value={noonPrepFee} onChange={(e)=>setNoonPrepFee(Number(e.target.value))} className="w-full px-6 py-4 rounded-2xl border-2 border-slate-50 bg-slate-50 focus:border-yellow-400 outline-none font-black text-slate-800" />
                        <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[10px] text-slate-300 font-bold uppercase">AED/UNIT</span>
                      </div>
                  </div>
              </div>
            </div>
          </div>

          {/* 目标利率优化模块 */}
          <div className="bg-slate-900 rounded-[2.5rem] p-10 text-white relative overflow-hidden shadow-2xl border border-white/5">
              <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none text-9xl">🎯</div>
              <h3 className="text-[11px] font-black uppercase tracking-[0.3em] mb-8 flex items-center gap-4">
                <span className="w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></span>
                TARGET MARGIN OPTIMIZATION
              </h3>
              <div className="flex flex-col md:flex-row items-center gap-12">
                  <div className="flex-1 w-full space-y-4">
                      <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">{t.calculator.targetMargin}</p>
                      <input 
                        type="number" 
                        value={targetMarginPercent} 
                        onChange={(e)=>setTargetMarginPercent(Number(e.target.value))} 
                        className="w-full bg-white/5 border-2 border-white/10 rounded-[1.5rem] px-8 py-5 text-4xl font-black text-white outline-none focus:border-yellow-400 transition-all" 
                      />
                  </div>
                  <div className="flex-1 w-full text-center md:text-right">
                      <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-4">{t.calculator.suggestedPrice}</p>
                      <div className="flex flex-col md:items-end">
                         <div className="text-6xl font-black text-yellow-400 tracking-tighter tabular-nums">{suggestedPrice.toFixed(2)}</div>
                         <div className="text-xl font-bold text-slate-500 uppercase mt-1">AED</div>
                      </div>
                  </div>
              </div>
          </div>
        </div>

        {/* 右侧结果大屏 */}
        <div className="xl:w-1/2 space-y-8">
          <div className="bg-white rounded-[3rem] shadow-2xl border border-slate-100 overflow-hidden flex flex-col h-full">
             
             {/* 核心结果卡片 */}
             <div className="bg-slate-900 p-10 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-yellow-400/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
                <div className="flex justify-between items-start mb-10 relative z-10">
                    <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">EXPECTED NET PROFIT</p>
                        <h3 className={`text-7xl font-black tracking-tighter tabular-nums ${result?.netProfit! > 0 ? 'text-green-400' : 'text-red-500'}`}>
                            {result?.netProfit.toFixed(2)} <span className="text-2xl font-bold text-slate-600 uppercase">AED</span>
                        </h3>
                    </div>
                    <div className="text-right">
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">{t.calculator.marginPercent}</p>
                        <p className={`text-5xl font-black tabular-nums ${result?.margin! > 20 ? 'text-green-400' : 'text-yellow-400'}`}>{result?.margin.toFixed(1)}%</p>
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-6 relative z-10">
                    <div className="bg-white/5 backdrop-blur-md p-5 rounded-2xl border border-white/10 text-center">
                        <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest mb-2">{t.calculator.shipWeight} (KG)</p>
                        <p className="text-2xl font-black text-white">{(result?.chargeableWeight || 0).toFixed(2)}</p>
                    </div>
                    <div className="bg-white/5 backdrop-blur-md p-5 rounded-2xl border border-white/10 text-center">
                        <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest mb-2">{t.calculator.roi}</p>
                        <p className="text-2xl font-black text-white">{result?.roi.toFixed(1)}%</p>
                    </div>
                    <div className="bg-white/5 backdrop-blur-md p-5 rounded-2xl border border-white/10 text-center">
                        <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest mb-2">{t.calculator.breakEven}</p>
                        <p className="text-2xl font-black text-yellow-400">{result?.breakEvenPrice.toFixed(2)}</p>
                    </div>
                </div>
             </div>

             {/* 饼图分析区 */}
             <div className="p-10 flex flex-col md:flex-row items-center gap-12 border-b border-slate-50">
                <div className="w-full md:w-1/2 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie data={chartData} cx="50%" cy="50%" innerRadius={75} outerRadius={105} paddingAngle={4} dataKey="value">
                                {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                            </Pie>
                            <RechartsTooltip contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'}} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
                <div className="w-full md:w-1/2 space-y-4">
                    <p className="text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] mb-6">{t.calculator.breakdown}</p>
                    {chartData.map(item => (
                        <div key={item.name} className="flex justify-between items-center text-xs font-bold py-1">
                            <div className="flex items-center gap-3">
                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                                <span className="text-slate-500 font-medium">{item.name}</span>
                            </div>
                            <span className="text-slate-900 tabular-nums">{item.value.toFixed(2)} AED</span>
                        </div>
                    ))}
                </div>
             </div>

             {/* 运营明细账 */}
             <div className="px-10 py-8 bg-slate-50/30">
                 <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-6">{t.calculator.opDetail}</p>
                 <div className="grid grid-cols-2 gap-x-16 gap-y-5">
                     {[
                        { label: t.calculator.fulfillmentFeeLabel, value: result?.fulfillmentFee },
                        { label: t.calculator.storageCost, value: result?.storageFee },
                        { label: t.calculator.commissionLabel, value: result?.noonCommission },
                        { label: t.calculator.vat, value: result?.vat }
                     ].map((item, i) => (
                         <div key={i} className="flex justify-between text-xs font-bold border-b border-slate-100 pb-3">
                             <span className="text-slate-400 font-medium">{item.label}</span>
                             <span className="text-slate-900">{(item.value || 0).toFixed(2)} AED</span>
                         </div>
                     ))}
                 </div>
             </div>

             {/* 老兵生存洞察 */}
             <div className="p-10 bg-white">
                <div className="bg-slate-50 rounded-[2rem] p-8 border border-slate-100">
                    <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 flex items-center gap-3">
                        <span className="text-lg">🛡️</span> {t.calculator.survivalInsights}
                    </h4>
                    <div className="space-y-4">
                        {result && result.margin < 20 && (
                            <div className="p-5 rounded-2xl flex items-start gap-4 bg-red-50 border border-red-100 text-red-900">
                                <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center shrink-0 text-white font-black text-[10px]">●</div>
                                <p className="text-xs font-bold leading-relaxed">利润预警：毛利低于20%在阿联酋极难存活（退货和广告是变量）。</p>
                            </div>
                        )}
                        {volumetricWeightG > weightG * 1.5 && (
                            <div className="p-5 rounded-2xl flex items-start gap-4 bg-yellow-50 border border-yellow-100 text-yellow-900">
                                <div className="w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center shrink-0 text-white font-black text-lg">⚠️</div>
                                <p className="text-xs font-bold leading-relaxed">抛货预警：建议优化包装方案或捆绑销售，以稀释抛重运费。</p>
                            </div>
                        )}
                        {result && result.netProfit > 15 && (
                            <div className="p-5 rounded-2xl flex items-start gap-4 bg-green-50 border border-green-100 text-green-900">
                                <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center shrink-0 text-white font-black text-[10px]">✔</div>
                                <p className="text-xs font-bold leading-relaxed">优选品类：单件利润丰厚，适合 FBN 闪电发货并开启精准 PPC。</p>
                            </div>
                        )}
                    </div>
                </div>
             </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default ProfitCalculator;
