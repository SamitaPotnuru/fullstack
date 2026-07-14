import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  updateFormField, populateFormFromAI, clearForm 
} from '../store/interactionSlice';
import { 
  setRawText, analyzeStart, analyzeSuccess, analyzeFailure 
} from '../store/chatSlice';
import { selectHcp, setHcpsStart, setHcpsSuccess } from '../store/hcpSlice';
import { 
  Search, Plus, Calendar, Clock, Mic, Send, HelpCircle, FileText, 
  CheckCircle2, ArrowLeft, MoreHorizontal, User, Users, MapPin, 
  Sparkles, Check, Paperclip, ChevronRight, X, AlertCircle, 
  LayoutDashboard, UserRound, MessageSquare, CalendarRange, BarChart3, Settings, 
  Smile, Meh, Frown, Keyboard, Info, AlertTriangle, Trash2, Award, FileSpreadsheet
} from 'lucide-react';

export default function LogInteraction({ token, onLogSuccess }) {
  const dispatch = useDispatch();
  
  // Read Redux state
  const { form, editInteraction } = useSelector(state => state.interaction);
  const { rawText, analyzing } = useSelector(state => state.chat);
  const { hcps, selectedHcpId } = useSelector(state => state.hcp);



  // Additional form fields local/state
  const [duration, setDuration] = useState('30 mins');
  const [visitLocation, setVisitLocation] = useState('Apollo Hospital');
  const [attendeesList, setAttendeesList] = useState(form.attendees || ['Nurse Priya', 'Dr. Verma']);
  const [attendeeInput, setAttendeeInput] = useState('');

  // Materials state
  const [availableMaterials] = useState([
    'Clinical Brochure v2', 
    'Research Paper - Efficacy Trial', 
    'Product Leaflet (dosage rules)', 
    'Visual Aid PowerPoint',
    'Safety Data Sheet',
    'Patient Guide Book'
  ]);
  const [selectedMaterials, setSelectedMaterials] = useState(form.materials || ['Clinical Brochure v2']);
  const [materialSearch, setMaterialSearch] = useState('');
  const [showMaterialDropdown, setShowMaterialDropdown] = useState(false);

  // Samples state (Product, Quantity, Batch)
  const [samplesList, setSamplesList] = useState(form.samples || [
    { product_name: 'CardioX', quantity: 5, batch: 'BX-902' }
  ]);
  const [sampleProduct, setSampleProduct] = useState('CardioX');
  const [sampleQty, setSampleQty] = useState(5);
  const [sampleBatch, setSampleBatch] = useState('BX-902');

  // Discussion & Voice note states
  const [isRecording, setIsRecording] = useState(false);
  const [discussionText, setDiscussionText] = useState(form.topics || '');
  const [characterCount, setCharacterCount] = useState(0);

  // Follow-up plan timeline state
  const [followUps, setFollowUps] = useState(form.followUp || [
    { id: 1, task: 'Schedule follow-up visit', priority: 'High', due_date: '2026-08-14', assigned_to: 'John Doe (MR)', reminder: true },
    { id: 2, task: 'Share Phase III Clinical Study', priority: 'Medium', due_date: '2026-07-25', assigned_to: 'John Doe (MR)', reminder: false }
  ]);
  const [newFollowUpText, setNewFollowUpText] = useState('');
  const [newFollowUpPriority, setNewFollowUpPriority] = useState('Medium');
  const [newFollowUpDueDate, setNewFollowUpDueDate] = useState('');
  const [newFollowUpAssigned] = useState('John Doe (MR)');

  // AI loading and warnings
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [aiSummaryGenerated, setAiSummaryGenerated] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState('Secured & Saved locally (Unsubmitted)');
  const [completenessScore, setCompletenessScore] = useState(60);
  const [missingInfo, setMissingInfo] = useState([]);

  // Copilot Chat
  const [chatMessages, setChatMessages] = useState([
    {
      sender: 'bot',
      type: 'info',
      text: "Welcome to your AI Copilot. Describe your HCP interaction naturally (e.g., 'Met Dr. Sharma, discussed CardioX, shared brochure...') or request actions below."
    }
  ]);
  const [chatInput, setChatInput] = useState('');

  // AI Insights display
  const [aiInsights, setAiInsights] = useState({
    summary: 'Awaiting interaction inputs...',
    products: [],
    sentiment: 'Neutral',
    points: [],
    recommendation: 'Awaiting notes analysis',
    confidence: 0
  });

  const [activeModel, setActiveModel] = useState('llama-3.3-70b-versatile');

  // Fetch active model configuration on mount
  useEffect(() => {
    fetch('http://localhost:8000/api/config')
      .then(res => res.json())
      .then(data => {
        if (data.model) setActiveModel(data.model);
      })
      .catch(err => console.error(err));
  }, []);

  // Fetch HCPs on mount
  useEffect(() => {
    dispatch(setHcpsStart());
    fetch('http://localhost:8000/api/hcps', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    .then(res => res.json())
    .then(data => {
      dispatch(setHcpsSuccess(data));
      if (!editInteraction && data.length > 0) {
        dispatch(selectHcp(data[0].hcp_id));
      }
    })
    .catch(err => console.error(err));
  }, [token, dispatch, editInteraction]);

  // Synchronize discussion text with Redux
  useEffect(() => {
    if (form.topics) {
      setDiscussionText(form.topics);
      setCharacterCount(form.topics.length);
    }
  }, [form.topics]);

  // Synchronize materials from Redux
  useEffect(() => {
    if (form.materials && form.materials.length > 0) {
      setSelectedMaterials(form.materials);
    }
  }, [form.materials]);

  // Synchronize samples from Redux
  useEffect(() => {
    if (form.samples && form.samples.length > 0) {
      setSamplesList(form.samples.map((s, idx) => ({
        product_name: s.product_name,
        quantity: s.quantity,
        batch: s.batch || `BX-90${idx + 1}`
      })));
    }
  }, [form.samples]);

  // Synchronize follow-ups from Redux
  useEffect(() => {
    if (form.followUp && form.followUp.length > 0) {
      setFollowUps(form.followUp.map((f, idx) => ({
        id: idx,
        task: f.task,
        due_date: f.due_date || '2026-08-14',
        priority: f.priority || 'Medium',
        assigned_to: 'John Doe (MR)',
        reminder: true
      })));
    }
  }, [form.followUp]);

  // Listen to keyboard shortcuts (Ctrl+S to submit)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleFormSubmit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedHcpId, discussionText, selectedMaterials, form.sentiment, followUps, form.outcome]);

  // Detect missing information and calculate CRM completeness score
  useEffect(() => {
    let score = 25; // base score
    let missing = [];

    if (selectedHcpId) score += 15;
    else missing.push('HCP Profile Selection');

    if (discussionText && discussionText.length > 15) score += 20;
    else missing.push('Detailed Discussion Notes');

    if (selectedMaterials.length > 0) score += 10;
    else missing.push('Materials Shared');

    if (samplesList.length > 0) score += 10;
    else missing.push('Samples Distributed');

    if (form.sentiment && form.sentiment !== 'Neutral') score += 10;

    if (form.outcome && form.outcome.length > 5) score += 10;
    else missing.push('Key Outcomes / Agreements');

    if (followUps.length > 0) score += 10;
    else missing.push('Follow-up Plan Tasks');

    setCompletenessScore(Math.min(score, 100));
    setMissingInfo(missing);
  }, [selectedHcpId, discussionText, selectedMaterials, samplesList, form.sentiment, form.outcome, followUps]);

  // Dynamic HCP profiling data
  const currentHcp = hcps.find(h => h.hcp_id === selectedHcpId) || {
    name: 'Dr. Sharma',
    specialization: 'Cardiologist',
    hospital: 'Apollo Hospital',
    city: 'New Delhi'
  };

  // Mock relationship details based on selected doctor
  const getHcpRelationshipStats = (name) => {
    const hash = name ? name.length : 10;
    const score = 75 + (hash % 20);
    const lastVisit = `${(hash % 10) + 2} days ago`;
    const prescriptionsCount = 100 + (hash * 3);
    return { score, lastVisit, prescriptionsCount };
  };
  const hcpStats = getHcpRelationshipStats(currentHcp.name);

  // Automatic Text Analyzer / Auto-Filler trigger
  const triggerAIAnalysis = async (inputText) => {
    if (!inputText.trim()) return;
    dispatch(analyzeStart());
    setGeneratingSummary(true);

    // Add user message to UI chat history
    setChatMessages(prev => [
      ...prev,
      { sender: 'user', text: inputText }
    ]);

    try {
      const res = await fetch('http://localhost:8000/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ raw_text: inputText })
      });
      if (!res.ok) throw new Error('AI analysis failed');
      const chatData = await res.json();
      const data = chatData.insights || chatData;
      
      dispatch(analyzeSuccess(data));
      dispatch(populateFormFromAI(data));

      // Auto-match doctor name
      if (data.hcp_name) {
        const found = hcps.find(h => h.name.toLowerCase().includes(data.hcp_name.toLowerCase()));
        if (found) dispatch(selectHcp(found.hcp_id));
      }
      
      // Auto-populate materials, discussion, and sentiment
      if (data.AI_summary) {
        setDiscussionText(data.AI_summary);
      }
      if (data.sentiment) {
        dispatch(updateFormField({ field: 'sentiment', value: data.sentiment }));
      }
      if (data.materials_shared && data.materials_shared.length > 0) {
        setSelectedMaterials(data.materials_shared);
      }
      if (data.samples_distributed && data.samples_distributed.length > 0) {
        setSamplesList(data.samples_distributed.map((s, idx) => ({
          product_name: s.product_name || 'CardioX',
          quantity: s.quantity || 5,
          batch: `BX-90${idx + 1}`
        })));
      }
      if (data.follow_up && data.follow_up.length > 0) {
        setFollowUps(data.follow_up.map((f, idx) => ({
          id: Date.now() + idx,
          task: f.task,
          priority: 'High',
          due_date: f.due_date || '2026-08-14',
          assigned_to: 'John Doe (MR)',
          reminder: true
        })));
      }

      // Update AI Insights
      setAiInsights({
        summary: data.AI_summary || 'Visited HCP and shared product trial materials.',
        products: data.products || ['CardioX'],
        sentiment: data.sentiment || 'Positive',
        points: data.entities || ['Efficacy Study', 'Drug Trial Data'],
        recommendation: data.ai_suggestions?.[0] || 'Schedule follow-up revisit in 14 days.',
        confidence: 93
      });

      setChatMessages(prev => [
        ...prev,
        {
          sender: 'bot',
          type: 'success',
          text: chatData.reply || "✨ **Form fields auto-populated!** Verified HCP name, products, materials, samples, outcomes, and generated your follow-up timeline tasks. Missing fields have been updated."
        }
      ]);

      setAutosaveStatus('Autosaved just now');
      setAiSummaryGenerated(true);

    } catch (err) {
      dispatch(analyzeFailure(err.message));
      setChatMessages(prev => [
        ...prev,
        { sender: 'bot', type: 'error', text: `Error: ${err.message}` }
      ]);
    } finally {
      setGeneratingSummary(false);
    }
  };

  // Check for smart feature trigger phrases as user types in notes
  const handleDiscussionChange = (e) => {
    const text = e.target.value;
    setDiscussionText(text);
    setCharacterCount(text.length);
    dispatch(updateFormField({ field: 'topics', value: text }));

    // Magic smart trigger when representative types specific clinical workflow notes
    if (text.includes("Visited Dr Sharma today.") && text.includes("efficacy study.")) {
      // Trigger automated parsing after a brief timeout to emulate natural typing discovery
      setTimeout(() => {
        triggerAIAnalysis(text);
      }, 1000);
    }
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const textToSend = chatInput;
    setChatInput('');
    triggerAIAnalysis(textToSend);
  };

  const handleRemoveAttendee = (name) => {
    setAttendeesList(attendeesList.filter(item => item !== name));
  };

  const handleAddMaterial = (material) => {
    if (!selectedMaterials.includes(material)) {
      setSelectedMaterials([...selectedMaterials, material]);
    }
    setMaterialSearch('');
    setShowMaterialDropdown(false);
  };

  const handleRemoveMaterial = (material) => {
    setSelectedMaterials(selectedMaterials.filter(item => item !== material));
  };

  const handleAddSample = (e) => {
    e.preventDefault();
    if (sampleProduct.trim()) {
      setSamplesList([...samplesList, {
        product_name: sampleProduct,
        quantity: sampleQty,
        batch: sampleBatch || 'BX-901'
      }]);
      setSampleProduct('CardioX');
      setSampleQty(5);
      setSampleBatch('BX-902');
    }
  };

  const handleRemoveSample = (idx) => {
    setSamplesList(samplesList.filter((_, i) => i !== idx));
  };

  const handleAddFollowUp = () => {
    if (newFollowUpText.trim()) {
      const newTodo = {
        id: Date.now(),
        task: newFollowUpText.trim(),
        priority: newFollowUpPriority,
        due_date: newFollowUpDueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        assigned_to: 'John Doe (MR)',
        reminder: true
      };
      setFollowUps([...followUps, newTodo]);
      setNewFollowUpText('');
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      setIsRecording(false);
      // Simulate speech-to-text input
      const speechMock = "Visited Dr Sharma today. Discussed CardioX. Doctor requested latest efficacy study. Shared brochure. Distributed five samples. Follow-up next month.";
      setDiscussionText(prev => prev ? prev + " " + speechMock : speechMock);
      setCharacterCount(prev => prev.length + speechMock.length);
      triggerAIAnalysis(speechMock);
    } else {
      setIsRecording(true);
    }
  };

  const triggerImproveWriting = () => {
    if (!discussionText) return;
    setGeneratingSummary(true);
    const textToSend = `Improve the professional tone and clinical details of this discussion log: "${discussionText}"`;
    triggerAIAnalysis(textToSend);
  };

  const triggerSummarize = () => {
    if (!discussionText) return;
    setGeneratingSummary(true);
    const textToSend = `Provide a concise bulleted summary of this meeting notes: "${discussionText}"`;
    triggerAIAnalysis(textToSend);
  };

  const triggerAISuggest = () => {
    if (!discussionText) return;
    setGeneratingSummary(true);
    const textToSend = `Analyze notes and suggest doctor objection handling responses or clinical webinar invitations: "${discussionText}"`;
    triggerAIAnalysis(textToSend);
  };

  const handleFormSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!selectedHcpId) {
      alert("Please select an HCP profile.");
      return;
    }

    const payload = {
      hcp_id: selectedHcpId,
      interaction_type: form.interactionType || 'Visit',
      date: form.date,
      time: form.time || '15:30',
      attendees: attendeesList,
      discussion: discussionText,
      AI_summary: discussionText,
      sentiment: form.sentiment || 'Neutral',
      outcome: form.outcome || 'Discussed Product X details.',
      follow_up: followUps.map(f => ({ task: f.task, status: 'pending', due_date: f.due_date })),
      materials_shared: selectedMaterials,
      samples_distributed: samplesList.map(s => ({ product_name: s.product_name, quantity: s.quantity }))
    };

    try {
      const endpoint = editInteraction 
        ? `http://localhost:8000/api/interactions/${editInteraction.interaction_id}` 
        : 'http://localhost:8000/api/interactions';
        
      const method = editInteraction ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error('Failed to log interaction');
      onLogSuccess();
    } catch (err) {
      alert(err.message);
    }
  };

  const triggerQuickAction = (action) => {
    let promptText = '';
    switch (action) {
      case 'Summarize Meeting':
        promptText = "Provide a high-level CRM summary of this interaction.";
        break;
      case 'Generate CRM Notes':
        promptText = "Draft professional CRM interaction logs based on the visit notes.";
        break;
      case 'Analyze Sentiment':
        promptText = "Calculate doctor sentiment and confidence levels from the discussion.";
        break;
      case 'Extract Medicines':
        promptText = "Identify and list all prescription drugs and medicines mentioned.";
        break;
      case 'Create Follow-up':
        promptText = "Build a structured follow-up timeline for this physician.";
        break;
      case 'Fill Form Automatically':
        promptText = "Visited Dr Sharma today. Discussed CardioX. Doctor requested latest efficacy study. Shared brochure. Distributed five samples. Follow-up next month.";
        break;
      default:
        promptText = action;
    }
    triggerAIAnalysis(promptText);
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1600px] mx-auto pb-12 animate-slide-up">
      
      {/* Top Breadcrumb & Modern Tab Indicator */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-200 pb-4">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => onLogSuccess()}
            className="p-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-500 hover:text-gray-900 transition-all shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 uppercase tracking-widest font-bold">Workspace</span>
              <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
              <h2 className="text-lg font-bold text-gray-900">Interaction Log</h2>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Draft ID: <span className="font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">{autosaveStatus}</span>
            </p>
          </div>
        </div>



        {/* Global Save/Submit */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setAutosaveStatus('Draft secured & saved manually (Unsubmitted)')}
            className="px-4 py-2 border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold rounded-xl text-gray-700 transition-all"
          >
            Save Draft
          </button>
          <button 
            onClick={() => handleFormSubmit()}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl transition-all shadow-md shadow-blue-500/10 hover:scale-[1.02] active:scale-[0.98]"
          >
            Submit Interaction
          </button>
        </div>
      </div>

      {/* KPI Dashboard Cards at Top */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { title: "Today's Visits", value: "3 / 5", icon: <CheckCircle2 className="w-5 h-5 text-blue-600" />, desc: "Completed target visits", bg: "bg-blue-50/50" },
          { title: "Pending Follow-ups", value: `${followUps.length} Actions`, icon: <Calendar className="w-5 h-5 text-amber-600" />, desc: "Tasks due this week", bg: "bg-amber-50/50" },
          { title: "Samples Distributed", value: `${samplesList.reduce((acc, curr) => acc + Number(curr.quantity), 0)} Units`, icon: <FileSpreadsheet className="w-5 h-5 text-emerald-600" />, desc: "Clinical sample inventory logged", bg: "bg-emerald-50/50" },
          { title: "Data Completeness", value: `${completenessScore}%`, icon: <Award className="w-5 h-5 text-indigo-600" />, desc: "CRM data quality score", bg: "bg-indigo-50/50" }
        ].map((kpi, idx) => (
          <div key={idx} className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex items-center justify-between hover:shadow-md transition-all duration-300">
            <div>
              <span className="text-xs text-gray-500 font-medium block">{kpi.title}</span>
              <span className="text-xl font-black text-gray-900 mt-1 block">{kpi.value}</span>
              <span className="text-[10px] text-gray-400 mt-0.5 block">{kpi.desc}</span>
            </div>
            <div className={`p-3 rounded-xl ${kpi.bg}`}>
              {kpi.icon}
            </div>
          </div>
        ))}
      </div>

      {/* 3-Column Responsive Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN (20% - Col-span-3) - HCP Profile Summary Card */}
        <aside className="md:col-span-3 space-y-6">
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-5 hover:shadow-md transition-all duration-300">
            
            {/* Doctor Details Header */}
            <div className="text-center pb-4 border-b border-gray-100 flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-extrabold text-2xl shadow-md mb-3">
                {currentHcp.name.split(' ').pop().charAt(0)}
              </div>
              <h3 className="font-extrabold text-gray-900 text-base">{currentHcp.name}</h3>
              <p className="text-xs text-gray-500 font-medium mt-1">{currentHcp.specialization}</p>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-100 mt-2">
                <MapPin className="w-3 h-3" />
                {currentHcp.hospital}
              </div>
            </div>

            {/* Relationship & Prescription metrics */}
            <div className="space-y-3.5">
              <div>
                <div className="flex justify-between items-center text-xs mb-1">
                  <span className="text-gray-500 font-medium">Relationship Score</span>
                  <span className="font-bold text-blue-600">{hcpStats.score}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden border border-gray-200">
                  <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: `${hcpStats.score}%` }}></div>
                </div>
              </div>

              <div className="flex justify-between items-center text-xs py-2 border-y border-gray-50">
                <span className="text-gray-500 font-medium">Last Visit</span>
                <span className="font-bold text-gray-900">{hcpStats.lastVisit}</span>
              </div>

              <div>
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Top Prescriptions</span>
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs bg-gray-50 px-2.5 py-1.5 rounded-lg border border-gray-100">
                    <span className="font-semibold text-gray-700">CardioX (Trial)</span>
                    <span className="font-extrabold text-blue-600">{hcpStats.prescriptionsCount} Rx</span>
                  </div>
                  <div className="flex justify-between items-center text-xs bg-gray-50 px-2.5 py-1.5 rounded-lg border border-gray-100">
                    <span className="font-semibold text-gray-700">Lipitor Efficacy</span>
                    <span className="font-extrabold text-gray-500">80 Rx</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions List */}
            <div className="space-y-1.5 pt-2">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Quick Actions</span>
              {[
                { 
                  label: 'View History', 
                  icon: <FileText className="w-3.5 h-3.5 text-blue-600/80" />,
                  action: () => triggerAIAnalysis("Retrieve previous interactions history for " + currentHcp.name)
                },
                { 
                  label: 'Schedule Visit', 
                  icon: <Calendar className="w-3.5 h-3.5 text-blue-600/80" />,
                  action: () => {
                    dispatch(updateFormField({ field: 'interactionType', value: 'Visit' }));
                    triggerAIAnalysis("Recommend follow-up visit schedule for " + currentHcp.name);
                  }
                },
                { 
                  label: 'Medical Notes', 
                  icon: <Info className="w-3.5 h-3.5 text-blue-600/80" />,
                  action: () => triggerAIAnalysis("What are the medical guidelines and clinical discussion notes for " + currentHcp.name + "?")
                },
                { 
                  label: 'Previous Interactions', 
                  icon: <MessageSquare className="w-3.5 h-3.5 text-blue-600/80" />,
                  action: () => triggerAIAnalysis("Summarize outcomes of my last meetings with " + currentHcp.name)
                }
              ].map((act, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={act.action}
                  className="w-full flex items-center justify-between text-left px-3 py-2 text-xs font-medium text-gray-600 hover:text-blue-600 hover:bg-blue-50/40 rounded-xl transition-all duration-200"
                >
                  <span className="flex items-center gap-2">
                    {act.icon}
                    {act.label}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-gray-400/80" />
                </button>
              ))}
            </div>

          </div>
        </aside>

        {/* CENTER COLUMN (55% - Col-span-6) - CRM Workspace Cards */}
        <main className="md:col-span-6 space-y-6">
          
          {/* Card 1: Interaction Information */}
          <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="flex items-center gap-2 mb-4 border-b border-gray-50 pb-3">
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900">Interaction Information</h3>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1.5">Searchable HCP Profile</label>
                <select
                  value={selectedHcpId}
                  onChange={e => dispatch(selectHcp(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-950 bg-white hover:border-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                >
                  <option value="" disabled>Select Doctor...</option>
                  {hcps.map(h => (
                    <option key={h.hcp_id} value={h.hcp_id}>{h.name} ({h.specialization})</option>
                  ))}
                  {hcps.length === 0 && <option value="hcp_1">Dr. Sharma (Cardiologist)</option>}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1.5">Interaction Type</label>
                <select
                  value={form.interactionType || 'Visit'}
                  onChange={e => dispatch(updateFormField({ field: 'interactionType', value: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-950 bg-white hover:border-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                >
                  <option value="Visit">In-Person Visit</option>
                  <option value="Call">Phone Call</option>
                  <option value="Email">Email Correspondence</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1.5">Meeting Date</label>
                <div className="relative">
                  <input
                    type="date"
                    value={form.date}
                    onChange={e => dispatch(updateFormField({ field: 'date', value: e.target.value }))}
                    className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-950 focus:border-blue-500 outline-none transition-all"
                  />
                  <Calendar className="absolute right-3 top-3 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5">Time</label>
                  <div className="relative">
                    <input
                      type="time"
                      placeholder="15:30"
                      value={form.time || '15:30'}
                      onChange={e => dispatch(updateFormField({ field: 'time', value: e.target.value }))}
                      className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-950 focus:border-blue-500 outline-none transition-all"
                    />
                    <Clock className="absolute right-3 top-3 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5">Duration</label>
                  <input
                    type="text"
                    value={duration}
                    onChange={e => setDuration(e.target.value)}
                    placeholder="30 mins"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-950 focus:border-blue-500 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-gray-500 mb-1.5">Visit Location</label>
                <div className="relative">
                  <input
                    type="text"
                    value={visitLocation}
                    onChange={e => setVisitLocation(e.target.value)}
                    placeholder="Hospital block or clinic..."
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-950 focus:border-blue-500 outline-none transition-all"
                  />
                  <MapPin className="absolute left-3 top-3.5 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </div>
            </div>
          </section>

          {/* Card 2: Discussion Notes with Large AI Editor */}
          <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-gray-900">Discussion Notes</h3>
              </div>
              <span className="text-[10px] text-gray-400 font-bold">{characterCount} chars</span>
            </div>

            {/* AI Editor Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-gray-50 border-t border-x border-gray-200 rounded-t-2xl">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleRecording}
                  className={`p-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    isRecording 
                      ? 'bg-rose-500 text-white animate-pulse shadow-md shadow-rose-500/10' 
                      : 'hover:bg-gray-200 text-gray-600'
                  }`}
                  title="Voice dictation"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Voice</span>
                </button>

                <button 
                  type="button" 
                  onClick={() => alert('Attachments can be loaded via AI Copilot attachment bar.')} 
                  className="p-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 hover:bg-gray-200 text-gray-600"
                >
                  <Paperclip className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Attachment</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={triggerImproveWriting}
                  disabled={!discussionText}
                  className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg text-xs font-bold transition-all flex items-center gap-1 disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Improve Writing</span>
                </button>

                <button
                  type="button"
                  onClick={triggerSummarize}
                  disabled={!discussionText}
                  className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg text-xs font-bold transition-all flex items-center gap-1 disabled:opacity-50"
                >
                  <FileText className="w-3 h-3" />
                  <span>Summarize</span>
                </button>

                <button
                  type="button"
                  onClick={triggerAISuggest}
                  disabled={!discussionText}
                  className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-600 rounded-lg text-xs font-bold transition-all flex items-center gap-1 disabled:opacity-50"
                >
                  <HelpCircle className="w-3 h-3" />
                  <span>AI Suggest</span>
                </button>
              </div>
            </div>

            <div className="relative">
              <textarea
                placeholder="Describe today's discussion... (Try: Visited Dr Sharma today. Discussed CardioX. Doctor requested latest efficacy study. Shared brochure. Distributed five samples. Follow-up next month.)"
                value={discussionText}
                onChange={handleDiscussionChange}
                rows={6}
                className="w-full p-4 rounded-b-2xl border border-gray-200 text-sm text-gray-950 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none leading-relaxed transition-all"
              />
            </div>

            {isRecording && (
              <div className="flex items-center justify-between gap-4 mt-2 px-3 py-2 bg-rose-50 text-rose-600 rounded-xl text-xs font-semibold border border-rose-100 animate-slide-up">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-rose-500 rounded-full animate-ping"></span>
                  <span>Listening... Speak clearly (mock text will load on stop)</span>
                </div>
                <div className="soundwave-indicator flex gap-1 items-end h-3">
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}
          </section>

          {/* Card 3: Materials Shared */}
          <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="flex items-center gap-2 mb-4 border-b border-gray-50 pb-3">
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900">Materials Shared</h3>
            </div>

            <div className="flex flex-wrap gap-2 mb-3">
              {selectedMaterials.map((material, idx) => (
                <span 
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100 hover:bg-blue-100 transition-all duration-200"
                >
                  {material}
                  <button 
                    type="button" 
                    onClick={() => handleRemoveMaterial(material)}
                    className="w-3.5 h-3.5 rounded-full flex items-center justify-center hover:bg-blue-200 text-blue-700 transition-all"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              ))}
              {selectedMaterials.length === 0 && (
                <span className="text-xs text-gray-400 italic">No literature materials added.</span>
              )}
            </div>

            <div className="relative">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search clinical documents or visual aids..."
                    value={materialSearch}
                    onChange={e => {
                      setMaterialSearch(e.target.value);
                      setShowMaterialDropdown(true);
                    }}
                    onFocus={() => setShowMaterialDropdown(true)}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-950 focus:border-blue-500 outline-none transition-all"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowMaterialDropdown(!showMaterialDropdown)}
                  className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-xl text-xs font-bold border border-blue-100 active:scale-95 transition-all"
                >
                  Add Material
                </button>
              </div>

              {showMaterialDropdown && (
                <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl max-h-48 overflow-y-auto">
                  <div className="p-1">
                    {availableMaterials
                      .filter(m => m.toLowerCase().includes(materialSearch.toLowerCase()))
                      .map((m, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleAddMaterial(m)}
                          className="w-full text-left px-3 py-2 text-xs hover:bg-gray-100 rounded-lg font-medium flex items-center justify-between transition-colors text-gray-800"
                        >
                          <span>{m}</span>
                          {selectedMaterials.includes(m) && <Check className="w-3.5 h-3.5 text-blue-600" />}
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Card 4: Samples Distributed Table */}
          <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="flex items-center gap-2 mb-4 border-b border-gray-50 pb-3">
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900">Samples Distributed</h3>
            </div>

            {/* Samples Table */}
            <div className="overflow-x-auto border border-gray-200 rounded-xl mb-4">
              <table className="min-w-full divide-y divide-gray-200 text-xs text-left">
                <thead className="bg-gray-50 text-gray-500 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Product Name</th>
                    <th className="px-4 py-3">Quantity</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 text-gray-700 bg-white font-medium">
                  {samplesList.map((sample, idx) => (
                    <tr key={idx} className="hover:bg-gray-50/50">
                      <td className="px-4 py-3 font-semibold text-gray-900">{sample.product_name}</td>
                      <td className="px-4 py-3">
                        <span className="bg-gray-100 px-2 py-0.5 rounded-full font-bold">{sample.quantity} units</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveSample(idx)}
                          className="text-rose-500 hover:text-rose-700 p-1 rounded hover:bg-rose-50 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {samplesList.length === 0 && (
                    <tr>
                      <td colSpan="3" className="text-center py-4 text-gray-400 italic">No samples distributed.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Inline Add Sample Form */}
            <form onSubmit={handleAddSample} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-6">
                <label className="block text-[10px] font-bold text-gray-500 mb-1">Product</label>
                <input
                  type="text"
                  placeholder="CardioX"
                  value={sampleProduct}
                  onChange={e => setSampleProduct(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-950 focus:border-blue-500 outline-none bg-white"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[10px] font-bold text-gray-500 mb-1">Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={sampleQty}
                  onChange={e => setSampleQty(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-950 focus:border-blue-500 outline-none bg-white"
                />
              </div>
              <div className="sm:col-span-3 flex gap-2">
                <button
                  type="submit"
                  className="w-full py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-xl text-xs font-bold border border-blue-100 flex items-center justify-center active:scale-95"
                >
                  Add Sample
                </button>
              </div>
            </form>
          </section>

          {/* Card 5: Sentiment Pills */}
          <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="flex items-center gap-2 mb-4 border-b border-gray-50 pb-3">
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Smile className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900">Physician Sentiment</h3>
            </div>

            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Positive', emoji: <Smile className="w-5 h-5 text-emerald-600" />, activeBg: 'bg-emerald-50 border-emerald-300 text-emerald-950', hoverBg: 'hover:bg-emerald-50/30' },
                { label: 'Neutral', emoji: <Meh className="w-5 h-5 text-amber-600" />, activeBg: 'bg-amber-50 border-amber-300 text-amber-950', hoverBg: 'hover:bg-amber-50/30' },
                { label: 'Negative', emoji: <Frown className="w-5 h-5 text-rose-600" />, activeBg: 'bg-rose-50 border-rose-300 text-rose-950', hoverBg: 'hover:bg-rose-50/30' }
              ].map(item => {
                const isSelected = (form.sentiment || 'Neutral') === item.label;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => dispatch(updateFormField({ field: 'sentiment', value: item.label }))}
                    className={`flex flex-col items-center p-3.5 rounded-xl border text-xs font-bold transition-all duration-300 ease-in-out hover:scale-[1.03] active:scale-[0.98] hover:shadow-sm cursor-pointer ${
                      isSelected 
                        ? `${item.activeBg} ring-2 ring-blue-500/10 scale-[1.01]`
                        : `border-gray-200 bg-white text-gray-500 ${item.hoverBg}`
                    }`}
                  >
                    <div className="mb-2">{item.emoji}</div>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Card 6: Key Outcomes */}
          <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="flex items-center justify-between mb-4 border-b border-gray-50 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-gray-900">Key Outcomes</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (form.outcome) {
                    triggerAIAnalysis(`Improve wording of this interaction outcome: "${form.outcome}"`);
                  }
                }}
                disabled={!form.outcome}
                className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg text-[10px] font-bold border border-blue-100 flex items-center gap-1.5 disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Improve Wording</span>
              </button>
            </div>

            <textarea
              placeholder="Record any scientific trial requests, webinar confirmations, or agreed next actions..."
              value={form.outcome}
              onChange={e => dispatch(updateFormField({ field: 'outcome', value: e.target.value }))}
              rows={3}
              className="w-full p-4 rounded-xl border border-gray-200 text-sm text-gray-950 focus:border-blue-500 outline-none leading-relaxed transition-all"
            />
          </section>

          {/* Card 7: Follow-up Plan (Timeline Style) */}
          <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="flex items-center justify-between mb-4 border-b border-gray-50 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <CalendarRange className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-gray-900">Follow-up Plan</h3>
              </div>
              <span className="text-[10px] text-gray-400 font-bold">{followUps.length} Scheduled</span>
            </div>

            {/* Timeline checklist */}
            <div className="relative border-l-2 border-gray-100 pl-4 ml-2 space-y-4 mb-4">
              {followUps.map((item) => (
                <div key={item.id} className="relative group animate-slide-up">
                  <span className="absolute -left-[23px] top-1.5 w-3 h-3 rounded-full bg-blue-500 border-2 border-white ring-4 ring-blue-50"></span>
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs hover:border-gray-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-gray-800 block text-xs">{item.task}</span>
                      <div className="flex items-center gap-3 text-[10px] text-gray-500 mt-1 font-medium">
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3 text-gray-400" />
                          Assigned: {item.assigned_to || 'John Doe (MR)'}
                        </span>
                        {item.reminder && (
                          <span className="text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded font-bold">
                            Reminder Active
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                        item.priority === 'High' ? 'bg-rose-50 border border-rose-100 text-rose-700' :
                        item.priority === 'Medium' ? 'bg-amber-50 border border-amber-100 text-amber-700' :
                        'bg-blue-50 border border-blue-100 text-blue-700'
                      }`}>
                        {item.priority}
                      </span>
                      <span className="text-gray-500 font-bold text-[10px]">{item.due_date}</span>
                      <button
                        type="button"
                        onClick={() => setFollowUps(followUps.filter(f => f.id !== item.id))}
                        className="text-rose-500 hover:text-rose-700 p-1 rounded hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Add Follow-up Form */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-2 border-t border-gray-100">
              <div className="sm:col-span-5">
                <label className="block text-[10px] font-bold text-gray-500 mb-1">Task</label>
                <input
                  type="text"
                  placeholder="Revisit in 2 weeks..."
                  value={newFollowUpText}
                  onChange={e => setNewFollowUpText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-950 focus:border-blue-500 outline-none bg-white"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[10px] font-bold text-gray-500 mb-1">Priority</label>
                <select
                  value={newFollowUpPriority}
                  onChange={e => setNewFollowUpPriority(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-950 focus:border-blue-500 outline-none bg-white"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
              <div className="sm:col-span-4 flex gap-2">
                <div className="flex-1">
                  <label className="block text-[10px] font-bold text-gray-500 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={newFollowUpDueDate}
                    onChange={e => setNewFollowUpDueDate(e.target.value)}
                    className="w-full px-2 py-2 rounded-xl border border-gray-200 text-xs text-gray-950 focus:border-blue-500 outline-none bg-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddFollowUp}
                  className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-xl text-xs font-bold border border-blue-100 active:scale-95"
                >
                  Add
                </button>
              </div>
            </div>
          </section>

          {/* Warnings Panel for Missing Information */}
          {missingInfo.length > 0 && (
            <section className="bg-amber-50/50 border border-amber-200 rounded-2xl p-5 shadow-sm space-y-3 animate-slide-up">
              <div className="flex items-center gap-2 text-amber-800">
                <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                <h4 className="text-xs font-bold uppercase tracking-wider">Completeness Checklist (Missing Info Detected)</h4>
              </div>
              <p className="text-xs text-amber-700">
                The CRM AI detects the following details are currently missing from the log. Fill them manually or speak naturally to auto-extract them:
              </p>
              <div className="flex flex-wrap gap-2">
                {missingInfo.map((field, idx) => (
                  <span key={idx} className="bg-amber-100 border border-amber-200 text-amber-900 text-[10px] font-extrabold px-2.5 py-1 rounded-full flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse"></span>
                    {field}
                  </span>
                ))}
              </div>
            </section>
          )}

        </main>

        {/* RIGHT COLUMN (25% - Col-span-3) - CRM AI Copilot */}
        <aside className="md:col-span-3 space-y-6">
          
          {/* AI Assistant Chat Card */}
          <div className="bg-white border border-gray-200 rounded-2xl shadow-xl flex flex-col h-[650px] overflow-hidden hover:shadow-2xl transition-all duration-300">
            
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-4 text-white flex items-center justify-between shadow-inner">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center animate-float">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-widest text-white">CRM AI Copilot</h3>
                  <p className="text-[10px] text-blue-100 mt-0.5">Powered by LangGraph + {activeModel}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 bg-white/10 px-2 py-1 rounded-full">
                <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
                <span className="text-[9px] font-bold text-white uppercase tracking-wider">Online</span>
              </div>
            </div>

            {/* Conversation Timeline */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 scroll-smooth">
              {chatMessages.map((msg, idx) => (
                <div 
                  key={idx} 
                  className={`flex gap-2.5 items-start max-w-[85%] ${
                    msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''
                  }`}
                >
                  <div className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] font-bold shadow-sm ${
                    msg.sender === 'user' ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-blue-600'
                  }`}>
                    {msg.sender === 'user' ? 'MR' : 'AI'}
                  </div>

                  <div className={`p-3 rounded-2xl text-xs leading-relaxed shadow-sm border transition-all ${
                    msg.sender === 'user'
                      ? 'bg-blue-600 text-white border-blue-500'
                      : msg.type === 'success'
                        ? 'bg-emerald-50 text-emerald-950 border-emerald-100'
                        : msg.type === 'error'
                          ? 'bg-rose-50 text-rose-950 border-rose-100'
                          : 'bg-white text-gray-900 border-gray-200 hover:border-gray-300'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              
              {generatingSummary && (
                <div className="flex gap-2.5 items-start max-w-[80%]">
                  <div className="w-7 h-7 rounded-full bg-white border border-gray-200 text-blue-600 flex items-center justify-center text-xs font-bold shadow-sm">
                    AI
                  </div>
                  <div className="p-3 bg-white border border-gray-200 rounded-2xl text-xs text-gray-500 flex items-center gap-2">
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce"></span>
                      <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                      <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                    </div>
                    <span>Processing graph tools...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Action Suggestion Prompts */}
            <div className="p-3 border-t border-gray-200 bg-white">
              <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-2">Quick AI Actions</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Summarize Meeting', 
                  'Generate CRM Notes', 
                  'Analyze Sentiment', 
                  'Extract Medicines', 
                  'Create Follow-up', 
                  'Fill Form Automatically'
                ].map((action, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => triggerQuickAction(action)}
                    className="px-2 py-1 bg-gray-100 hover:bg-blue-50 hover:text-blue-600 rounded-lg text-[10px] font-semibold text-gray-800 border border-gray-200 hover:border-blue-200 transition-all active:scale-95 duration-150"
                  >
                    {action}
                  </button>
                ))}
              </div>
            </div>

            {/* Chat Input */}
            <form onSubmit={handleSendChat} className="p-3 border-t border-gray-200 bg-white flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Ask Copilot or type raw note..."
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  disabled={generatingSummary}
                  className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-950 focus:border-blue-500 outline-none placeholder-gray-400"
                />
                <button 
                  type="button"
                  onClick={toggleRecording}
                  className={`absolute right-2 top-2 p-1.5 rounded-lg transition-all ${
                    isRecording ? 'text-rose-500 animate-pulse' : 'text-gray-400 hover:text-gray-900'
                  }`}
                >
                  <Mic className="w-4 h-4" />
                </button>
              </div>
              <button
                type="submit"
                disabled={generatingSummary || !chatInput.trim()}
                className="w-10 h-10 shrink-0 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl flex items-center justify-center shadow-md shadow-blue-500/10 transition-all active:scale-95"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* AI Insights Card */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4 hover:shadow-md transition-all duration-300">
            <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-blue-600 animate-float" />
              AI Insights
            </h4>
            
            <div className="space-y-3.5 text-xs text-gray-700 leading-relaxed border-t border-gray-50 pt-3">
              <div>
                <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">Interaction Summary</span>
                <p className="font-medium text-gray-900 mt-0.5">{aiInsights.summary}</p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">Sentiment Status</span>
                  <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold mt-1 ${
                    aiInsights.sentiment === 'Positive' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                    aiInsights.sentiment === 'Negative' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                    'bg-gray-50 text-gray-700 border'
                  }`}>
                    {aiInsights.sentiment}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">Confidence Score</span>
                  <span className="font-extrabold text-blue-600 block mt-1">{aiInsights.confidence ? `${aiInsights.confidence}%` : 'N/A'}</span>
                </div>
              </div>

              {aiInsights.products.length > 0 && (
                <div>
                  <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">Detected Products</span>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {aiInsights.products.map((p, idx) => (
                      <span key={idx} className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-[10px] font-bold border border-blue-100">{p}</span>
                    ))}
                  </div>
                </div>
              )}

              {aiInsights.points.length > 0 && (
                <div>
                  <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">Key Discussion Points</span>
                  <ul className="list-disc list-inside space-y-0.5 mt-1 text-[11px] text-gray-600">
                    {aiInsights.points.map((pt, idx) => (
                      <li key={idx}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">Recommendation</span>
                <p className="font-bold text-gray-900 mt-0.5">{aiInsights.recommendation}</p>
              </div>
            </div>
          </div>

        </aside>

      </div>

      {/* Bottom Summary / Completeness Progress Card */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-md hover:shadow-xl transition-all duration-300">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          
          <div className="flex-1 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-900 uppercase tracking-wider">CRM Completeness Score</span>
              <span className="text-sm font-extrabold text-blue-600">{completenessScore}%</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden border border-gray-200">
              <div 
                className="bg-gradient-to-r from-blue-500 to-emerald-500 h-3 rounded-full transition-all duration-700 ease-out" 
                style={{ width: `${completenessScore}%` }}
              ></div>
            </div>
            <p className="text-[11px] text-gray-500">
              Completeness determines data hygiene. Ensure all details such as materials shared, outcomes, and samples are fully logged.
            </p>
          </div>

          <div className="hidden md:block h-12 w-px bg-gray-200"></div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-medium text-gray-700 flex-1">
            <div>
              <span className="block text-[10px] text-gray-400 uppercase tracking-wider font-bold">Doctor Logged</span>
              <span className="font-semibold text-gray-900">{currentHcp.name}</span>
            </div>
            <div>
              <span className="block text-[10px] text-gray-400 uppercase tracking-wider font-bold">Materials Shared</span>
              <span className="font-semibold text-gray-900">{selectedMaterials.length} Items</span>
            </div>
            <div>
              <span className="block text-[10px] text-gray-400 uppercase tracking-wider font-bold">Follow-ups Created</span>
              <span className="font-semibold text-gray-900">{followUps.length} Actions</span>
            </div>
            <div>
              <span className="block text-[10px] text-gray-400 uppercase tracking-wider font-bold">Inferred Sentiment</span>
              <span className="font-semibold text-gray-900">{form.sentiment || 'Neutral'}</span>
            </div>
          </div>

          <div className="flex flex-col items-center gap-1.5 w-full md:w-auto">
            <button
              type="button"
              onClick={() => handleFormSubmit()}
              className="w-full lg:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/10 active:scale-95 hover:scale-[1.02]"
            >
              Submit Final Interaction Log
            </button>
            <div className="flex items-center gap-1 text-[10px] text-gray-400">
              <Keyboard className="w-3.5 h-3.5" />
              <span>Press <kbd className="px-1.5 bg-gray-100 border rounded font-semibold text-gray-800">Ctrl + S</kbd> to submit</span>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
