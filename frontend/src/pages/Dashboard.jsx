import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchInteractionsStart, fetchInteractionsSuccess, fetchInteractionsFailure 
} from '../store/interactionSlice';
import { setHcpsStart, setHcpsSuccess, setHcpsFailure, addHcpSuccess } from '../store/hcpSlice';
import { Search, UserCheck, Calendar, TrendingUp, AlertCircle, RefreshCw, FileText, Sparkles, Filter, CheckCircle, Clock, Edit2 } from 'lucide-react';

export default function Dashboard({ token, onNavToLog, onEditInteraction }) {
  const dispatch = useDispatch();
  const { interactions, loading: intLoading } = useSelector(state => state.interaction);
  const { hcps, loading: hcpLoading } = useSelector(state => state.hcp);

  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedSentiment, setSelectedSentiment] = useState('all');

  const [showAddHCP, setShowAddHCP] = useState(false);
  const [hcpName, setHcpName] = useState('');
  const [hcpSpecialty, setHcpSpecialty] = useState('');
  const [hcpHospital, setHcpHospital] = useState('');
  const [hcpCity, setHcpCity] = useState('');
  const [hcpPhone, setHcpPhone] = useState('');
  const [hcpEmail, setHcpEmail] = useState('');
  const [hcpSaving, setHcpSaving] = useState(false);

  const fetchData = async () => {
    dispatch(fetchInteractionsStart());
    dispatch(setHcpsStart());
    setError('');
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [intRes, hcpRes] = await Promise.all([
        fetch('http://localhost:8000/api/interactions', { headers }),
        fetch('http://localhost:8000/api/hcps', { headers })
      ]);

      if (!intRes.ok || !hcpRes.ok) {
        throw new Error('Failed to load dashboard data');
      }

      const intData = await intRes.json();
      const hcpData = await hcpRes.json();

      dispatch(fetchInteractionsSuccess(intData));
      dispatch(setHcpsSuccess(hcpData));
    } catch (err) {
      setError(err.message);
      dispatch(fetchInteractionsFailure(err.message));
      dispatch(setHcpsFailure(err.message));
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleCreateHCP = async (e) => {
    e.preventDefault();
    setHcpSaving(true);
    try {
      const res = await fetch('http://localhost:8000/api/hcps', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: hcpName,
          specialization: hcpSpecialty,
          hospital: hcpHospital,
          city: hcpCity || 'New York',
          phone: hcpPhone || '555-0100',
          email: hcpEmail || null
        })
      });

      if (!res.ok) throw new Error('Failed to add Healthcare Professional');
      
      const newHCP = await res.json();
      dispatch(addHcpSuccess(newHCP));
      setHcpName('');
      setHcpSpecialty('');
      setHcpHospital('');
      setHcpCity('');
      setHcpPhone('');
      setHcpEmail('');
      setShowAddHCP(false);
    } catch (err) {
      alert(err.message);
    } finally {
      setHcpSaving(false);
    }
  };

  const totalLogs = interactions.length;
  const receptiveLogs = interactions.filter(i => i.sentiment === 'Positive').length;
  const concernedLogs = interactions.filter(i => i.sentiment === 'Neutral').length; // or count negative
  
  const pendingTasks = [];
  interactions.forEach(int => {
    if (int.follow_up) {
      int.follow_up.forEach(f => {
        if (f.status === 'pending') {
          pendingTasks.push({
            ...f,
            hcp_name: int.hcp_name,
            interaction_date: int.date
          });
        }
      });
    }
  });

  const filteredInteractions = interactions.filter(item => {
    const matchesSearch = 
      (item.hcp_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.discussion || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.samples || []).some(s => s.product_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.materials || []).some(m => m.material_name.toLowerCase().includes(searchTerm.toLowerCase()));
      
    const hcp = hcps.find(h => h.hcp_id === item.hcp_id);
    const specialty = hcp ? hcp.specialization : '';
    const matchesSpecialty = selectedSpecialty === 'all' || specialty === selectedSpecialty;
    const matchesType = selectedType === 'all' || item.interaction_type === selectedType;
    const matchesSentiment = selectedSentiment === 'all' || item.sentiment === selectedSentiment;

    return matchesSearch && matchesSpecialty && matchesType && matchesSentiment;
  });

  const specialties = Array.from(new Set(hcps.map(h => h.specialization)));
  const loading = intLoading || hcpLoading;

  return (
    <div className="space-y-8 animate-fadeIn">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Representative Dashboard</h2>
          <p className="text-gray-500 text-sm">Monitor doctor relationships, sentiments, and follow-ups.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={fetchData} 
            className="p-2.5 rounded-xl border border-gray-200 text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-all bg-white shadow-sm"
            title="Refresh Data"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
          <button
            onClick={() => setShowAddHCP(!showAddHCP)}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/10 text-sm font-semibold transition-all hover:scale-[1.01] active:scale-[0.99]"
          >
            + Add Healthcare Professional
          </button>
        </div>
      </div>

      {showAddHCP && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop Overlay */}
          <div 
            className="fixed inset-0 bg-gray-950/40 backdrop-blur-sm transition-opacity"
            onClick={() => setShowAddHCP(false)}
          ></div>

          {/* Sliding Drawer Container */}
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl z-50 flex flex-col border-l border-gray-200 animate-slide-left p-6">
            
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-base font-extrabold text-gray-900">Add Healthcare Professional</h3>
                <p className="text-xs text-gray-500 mt-1">Register a new HCP profile in the CRM database.</p>
              </div>
              <button 
                onClick={() => setShowAddHCP(false)}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-900 hover:bg-gray-50 transition-all border border-transparent hover:border-gray-200"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" className="lucide lucide-x"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={handleCreateHCP} className="flex-1 flex flex-col justify-between overflow-hidden">
              <div className="flex-1 overflow-y-auto py-6 space-y-6 pr-1">
                
                {/* Section 1: Profile Info */}
                <div className="space-y-4">
                  <span className="block text-[10px] text-blue-600 font-extrabold uppercase tracking-widest">HCP Profile Info</span>
                  
                  <div>
                    <label className="block text-[10px] text-gray-400 font-bold mb-1.5 uppercase tracking-wider">HCP Full Name</label>
                    <input
                      type="text"
                      required
                      placeholder="Dr. Alexander Pierce"
                      value={hcpName}
                      onChange={e => setHcpName(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-950 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none bg-white transition-all shadow-inner"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-400 font-bold mb-1.5 uppercase tracking-wider">Specialization</label>
                    <input
                      type="text"
                      required
                      placeholder="Cardiology / Oncology / Pediatrics"
                      value={hcpSpecialty}
                      onChange={e => setHcpSpecialty(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-950 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none bg-white transition-all shadow-inner"
                    />
                  </div>
                </div>

                {/* Section 2: Contact & Location */}
                <div className="space-y-4 pt-4 border-t border-gray-50">
                  <span className="block text-[10px] text-blue-600 font-extrabold uppercase tracking-widest">Contact & Practice Location</span>

                  <div>
                    <label className="block text-[10px] text-gray-400 font-bold mb-1.5 uppercase tracking-wider">Clinic/Hospital</label>
                    <input
                      type="text"
                      required
                      placeholder="St. Jude Cardiac Center"
                      value={hcpHospital}
                      onChange={e => setHcpHospital(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-950 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none bg-white transition-all shadow-inner"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-400 font-bold mb-1.5 uppercase tracking-wider">City</label>
                    <input
                      type="text"
                      placeholder="New York"
                      value={hcpCity}
                      onChange={e => setHcpCity(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-950 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none bg-white transition-all shadow-inner"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-400 font-bold mb-1.5 uppercase tracking-wider">Phone</label>
                    <input
                      type="text"
                      placeholder="+1-555-0100"
                      value={hcpPhone}
                      onChange={e => setHcpPhone(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-950 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none bg-white transition-all shadow-inner"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-400 font-bold mb-1.5 uppercase tracking-wider">Email (Optional)</label>
                    <input
                      type="email"
                      placeholder="a.pierce@hospital.com"
                      value={hcpEmail}
                      onChange={e => setHcpEmail(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-950 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none bg-white transition-all shadow-inner"
                    />
                  </div>
                </div>

              </div>

              {/* Action Buttons Footer */}
              <div className="border-t border-gray-100 pt-4 flex justify-end gap-3 bg-white">
                <button
                  type="button"
                  onClick={() => setShowAddHCP(false)}
                  className="px-5 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 hover:text-gray-900 text-sm font-semibold transition-all active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={hcpSaving}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-sm transition-all shadow-md shadow-blue-500/10 active:scale-95 hover:scale-[1.01]"
                >
                  {hcpSaving ? 'Saving...' : 'Save HCP Profile'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300 flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-xs uppercase tracking-wider font-bold">Total Logs</p>
            <h3 className="text-3xl font-black text-gray-900 mt-2">{totalLogs}</h3>
          </div>
          <div className="bg-blue-50 p-3.5 rounded-2xl border border-blue-100 text-blue-600">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300 flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-xs uppercase tracking-wider font-bold">Positive Sentiments</p>
            <h3 className="text-3xl font-black text-emerald-600 mt-2">{receptiveLogs}</h3>
          </div>
          <div className="bg-emerald-50 p-3.5 rounded-2xl border border-emerald-100 text-emerald-600">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300 flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-xs uppercase tracking-wider font-bold">Neutral Sentiments</p>
            <h3 className="text-3xl font-black text-amber-600 mt-2">{concernedLogs}</h3>
          </div>
          <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-100 text-amber-600">
            <AlertCircle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300 flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-xs uppercase tracking-wider font-bold">Pending Follow-ups</p>
            <h3 className="text-3xl font-black text-indigo-600 mt-2">{pendingTasks.length}</h3>
          </div>
          <div className="bg-indigo-50 p-3.5 rounded-2xl border border-indigo-100 text-indigo-600">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-600" />
                Logged Interactions
              </h3>
              
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-3.5 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search interactions..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-950 focus:border-blue-500 outline-none bg-white transition-all"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-100">
              <span className="text-xs text-gray-500 flex items-center gap-1.5 font-bold uppercase tracking-wider">
                <Filter className="w-3.5 h-3.5 text-blue-600" /> Filters:
              </span>
              
              <select
                value={selectedSpecialty}
                onChange={e => setSelectedSpecialty(e.target.value)}
                className="bg-white border border-gray-200 text-gray-600 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
              >
                <option value="all">All Specialties</option>
                {specialties.map(spec => (
                  <option key={spec} value={spec}>{spec}</option>
                ))}
              </select>

              <select
                value={selectedType}
                onChange={e => setSelectedType(e.target.value)}
                className="bg-white border border-gray-200 text-gray-600 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
              >
                <option value="all">All Types</option>
                <option value="Call">Call</option>
                <option value="Visit">Visit</option>
                <option value="Email">Email</option>
              </select>

              <select
                value={selectedSentiment}
                onChange={e => setSelectedSentiment(e.target.value)}
                className="bg-white border border-gray-200 text-gray-600 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
              >
                <option value="all">All Sentiments</option>
                <option value="Positive">Positive</option>
                <option value="Neutral">Neutral</option>
                <option value="Negative">Negative</option>
              </select>
            </div>

            {loading ? (
              <div className="text-center py-12 text-gray-500 text-sm">Loading interactions...</div>
            ) : filteredInteractions.length === 0 ? (
              <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-xl space-y-4">
                <p className="text-gray-500 text-sm">No interactions found matching filters.</p>
                <button
                  onClick={onNavToLog}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-md shadow-blue-500/10"
                >
                  Log Your First Interaction
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredInteractions.map(item => (
                  <div key={item.interaction_id} className="p-4 rounded-xl border border-gray-200 bg-gray-50/20 hover:border-gray-300 transition-all space-y-3 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-gray-900 text-sm">{item.hcp_name}</h4>
                          <span className="text-[10px] text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full font-bold">
                            {hcps.find(h => h.hcp_id === item.hcp_id)?.specialization || 'General'}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{item.date}</p>
                      </div>
                      
                      <div className="flex items-center gap-2.5">
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                          item.interaction_type === 'Visit' ? 'bg-purple-50 border-purple-100 text-purple-700' :
                          item.interaction_type === 'Call' ? 'bg-blue-50 border-blue-100 text-blue-700' :
                          'bg-amber-50 border-amber-100 text-amber-700'
                        }`}>
                          {item.interaction_type}
                        </span>

                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                          item.sentiment === 'Positive' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' :
                          item.sentiment === 'Negative' ? 'bg-rose-50 border-rose-100 text-rose-700' :
                          'bg-gray-50 border-gray-200 text-gray-600'
                        }`}>
                          {item.sentiment}
                        </span>

                        <button
                          onClick={() => onEditInteraction(item)}
                          className="p-1.5 rounded-lg border border-gray-200 bg-white text-gray-500 hover:text-blue-600 hover:border-blue-100 hover:bg-blue-50/50 shadow-sm transition-all"
                          title="Edit Interaction Log"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-white border border-gray-150 space-y-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-[10px] text-blue-600 font-bold uppercase tracking-wider">
                          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                          Discussion Summary
                        </div>
                        <p className="text-xs text-gray-700 leading-relaxed">{item.AI_summary}</p>
                      </div>

                      {item.outcome && (
                        <div className="space-y-1 pt-1.5 border-t border-gray-100">
                          <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">Meeting Outcome</span>
                          <p className="text-xs text-gray-600">{item.outcome}</p>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                        {(item.samples || []).map((s, sidx) => (
                          <span key={sidx} className="text-[10px] bg-blue-50/50 border border-blue-100/50 text-blue-700 px-2 py-0.5 rounded-md font-semibold">
                            Product: {s.product_name} ({s.quantity})
                          </span>
                        ))}
                        {(item.materials || []).map((m, midx) => (
                          <span key={midx} className="text-[10px] bg-cyan-50 border border-cyan-100 text-cyan-700 px-2 py-0.5 rounded-md font-semibold">
                            Material: {m.material_name}
                          </span>
                        ))}
                        {(item.entities || []).map(ent => (
                          <span key={ent} className="text-[10px] bg-gray-100 border border-gray-200 text-gray-600 px-2 py-0.5 rounded-md">
                            {ent}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4 shadow-sm hover:shadow-md transition-all duration-300">
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-blue-600" />
              Follow-up Action Items
            </h3>
            
            {loading ? (
              <div className="text-center py-6 text-gray-500 text-xs">Loading tasks...</div>
            ) : pendingTasks.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center border border-dashed border-gray-200 bg-gray-50/50 rounded-xl">
                No pending follow-up action items.
              </p>
            ) : (
              <div className="space-y-3.5">
                {pendingTasks.map((task, idx) => (
                  <div key={idx} className="p-3 rounded-xl border border-gray-200 bg-gray-50/50 hover:bg-blue-50/30 transition-all flex items-start justify-between gap-3 shadow-sm">
                    <div className="space-y-1">
                      <p className="text-xs text-gray-800 font-bold">{task.task}</p>
                      <div className="flex items-center gap-2 text-[10px] text-gray-500 font-semibold">
                        <span>HCP: {task.hcp_name}</span>
                        <span>•</span>
                        <span className="flex items-center gap-0.5">
                          <Clock className="w-3 h-3 text-blue-600" />
                          Due: {task.due_date || 'Next week'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
