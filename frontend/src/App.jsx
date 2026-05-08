import { useState, useRef } from 'react'
import html2pdf from 'html2pdf.js'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import './App.css'

// Neon Color Palette for Cyberpunk Charts
const COLORS = ['#00f0ff', '#ef4444', '#f59e0b', '#10b981', '#8b5cf6', '#ff00ff'];

function App() {
  const [view, setView] = useState('landing')
  const [selectedImages, setSelectedImages] = useState([])
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)
  const [error, setError] = useState(null)
  const reportRef = useRef()

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files)
    if (files.length > 0) {
      const filesWithPreviews = files.map(file => ({
        file,
        previewUrl: URL.createObjectURL(file)
      }))
      setSelectedImages(filesWithPreviews)
      setResults(null)
      setError(null)
    }
  }

  const analyzeImages = async () => {
    if (selectedImages.length === 0) return
    setLoading(true)
    setError(null)
    
    const formData = new FormData()
    selectedImages.forEach(imgData => {
      formData.append('images', imgData.file)
    })

    try {
      const response = await fetch('http://127.0.0.1:5000/api/analyze', {
        method: 'POST',
        body: formData,
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Failed to analyze telemetry')
      setResults(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const downloadPDF = () => {
    const element = reportRef.current
    const opt = {
      margin: 0.5,
      filename: 'SYS_DIAGNOSTIC_REPORT.pdf',
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#0B101E' },
      jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
    }
    html2pdf().set(opt).from(element).save()
  }

  const getDashboardData = () => {
    if (!results) return { stats: null, pieData: [], barData: [] };
    let total = results.length;
    let faults = 0;
    let maxLoss = 0;
    const faultCounts = {};
    const barData = [];

    results.forEach((r, index) => {
      if (r.Severity !== 'None' && r.Severity !== 'Safe') faults++;
      let loss = 0;
      const match = r.Efficiency_Loss_Estimate.match(/\d+/g);
      if (match) {
        loss = Math.max(...match.map(Number));
        if (loss > maxLoss) maxLoss = loss;
      }
      const faultName = r.Fault_Detected === 'None' ? 'OPTIMAL' : r.Fault_Detected;
      faultCounts[faultName] = (faultCounts[faultName] || 0) + 1;
      barData.push({ name: `TARGET_${index + 1}`, loss: loss, fault: faultName });
    });

    const pieData = Object.keys(faultCounts).map(key => ({ name: key, value: faultCounts[key] }));
    return { stats: { total, faults, maxLoss }, pieData, barData };
  }

  const { stats, pieData, barData } = getDashboardData();

  const tooltipStyle = { backgroundColor: 'rgba(5, 11, 20, 0.9)', border: '1px solid #00f0ff', color: '#e2e8f0' };

  if (view === 'landing') {
    return (
      <div className="landing-container dark-theme">
        <header className="navbar">
          <div className="logo"><span className="glow-text">SYS.</span> SOLAR_MATRIX</div>
          <div className="status-indicator">SYSTEM ONLINE <span className="pulse-dot"></span></div>
        </header>

        <main className="hero-section">
          <div className="hero-content">
            <h1 className="hero-title">Automated <span className="highlight-text">Diagnostic</span> Matrix</h1>
            <p className="hero-subtitle">Upload field telemetry to initialize the AI analytical dashboard. Detect anomalies and power degradation in real-time.</p>
            <button className="cyber-button large" onClick={() => setView('scanner')}>INITIALIZE WORKSPACE</button>
          </div>
        </main>

        {/* --- NEW PROJECT EXPLANATION SECTION --- */}
        <section className="project-info-section">
          <h2 className="info-heading glow-text">SYSTEM CAPABILITIES</h2>
          
          <div className="features-grid">
            <div className="feature-card glass-panel cyber-border">
              <div className="feature-icon glow-text">👁️‍🗨️</div>
              <h3 className="feature-title">Neural Vision Detection</h3>
              <p className="feature-desc">Utilizes advanced computer vision to instantly identify physical cracks, shattered cells, dust accumulation, and thermal hotspots from optical telemetry.</p>
            </div>
            
            <div className="feature-card glass-panel cyber-border">
              <div className="feature-icon glow-text">📊</div>
              <h3 className="feature-title">Degradation Analytics</h3>
              <p className="feature-desc">Calculates precise efficiency loss percentages and provides estimated remediation costs based on the severity and type of the detected anomaly.</p>
            </div>

            <div className="feature-card glass-panel cyber-border">
              <div className="feature-icon glow-text">⚡</div>
              <h3 className="feature-title">Batch Processing Matrix</h3>
              <p className="feature-desc">Analyze entire solar farms in seconds. Upload multiple panel arrays simultaneously for rapid, concurrent diagnostic generation.</p>
            </div>
          </div>

          <div className="how-it-works glass-panel">
            <h3 className="feature-title text-cyan" style={{fontSize: '1.5rem', marginBottom: '1rem'}}>OPERATIONAL PROTOCOL</h3>
            <p className="feature-desc" style={{marginBottom: '2rem'}}>The Solar_Matrix system bypasses manual inspection delays by running localized AI algorithms directly against field data.</p>
            
            <div className="steps-container">
              <div className="step-card">
                <span className="step-num glow-text">01.</span>
                <span><strong className="text-cyan">INPUT:</strong> Upload visual telemetry data (Standard or Thermal drone imagery) into the secure workspace.</span>
              </div>
              <div className="step-card">
                <span className="step-num glow-text">02.</span>
                <span><strong className="text-yellow">PROCESSING:</strong> The multimodal AI engine analyzes module integrity and generates structural JSON diagnostics.</span>
              </div>
              <div className="step-card">
                <span className="step-num glow-text">03.</span>
                <span><strong className="text-green">OUTPUT:</strong> Review the interactive dashboard and export a comprehensive PDF maintenance log.</span>
              </div>
            </div>
          </div>
        </section>
        {/* --- END NEW SECTION --- */}
      </div>
    )
  }

  return (
    <div className="layout-container dark-theme">
      <nav className="top-nav cyber-border-bottom">
        <div className="logo"><span className="glow-text">SYS.</span> SOLAR_MATRIX</div>
        <div className="nav-actions">
          {results && <button onClick={downloadPDF} className="cyber-button-alt mr-2">EXPORT REPORT</button>}
          <button className="nav-link" onClick={() => {
            setView('landing'); setResults(null); setSelectedImages([]);
          }}>TERMINATE [X]</button>
        </div>
      </nav>

      <div className="workspace-grid">
        <div className="control-panel">
          <div className="card glass-panel h-full">
            <h2 className="section-title glow-text">TELEMETRY INPUT</h2>
            
            <div className="upload-zone cyber-border">
              <input type="file" multiple accept="image/*" onChange={handleImageChange} className="hidden-input" id="file-upload" />
              <label htmlFor="file-upload" className="upload-label">
                <span className="upload-icon-svg glow-text">⇪</span>
                <span className="upload-text">UPLOAD TELEMETRY</span>
              </label>
            </div>

            {selectedImages.length > 0 && (
              <div className="preview-container">
                <div className="grid-gallery">
                  {selectedImages.map((img, index) => (
                    <div key={index} className={`gallery-item ${loading ? 'is-scanning' : ''}`}>
                      <img src={img.previewUrl} alt={`Preview ${index}`} className="preview-image" />
                      {loading && <div className="scan-line"></div>}
                      <div className="img-badge">FEED_{index + 1}</div>
                    </div>
                  ))}
                </div>
                
                <button onClick={analyzeImages} disabled={loading} className="cyber-button full-width mt-4">
                  {loading ? 'EXECUTING AI ALGORITHMS...' : `SCAN ${selectedImages.length} TARGET(S)`}
                </button>
              </div>
            )}
            {error && <div className="error-box mt-4">CRITICAL ERROR: {error}</div>}
          </div>
        </div>

        <div className="dashboard-panel">
          <div className="metrics-grid">
            <div className="metric-card glass-panel">
              <span className="metric-label">TARGETS SCANNED</span>
              <span className="metric-value text-cyan">{results ? stats.total : '--'}</span>
            </div>
            <div className="metric-card glass-panel">
              <span className="metric-label">ANOMALIES DETECTED</span>
              <span className={`metric-value ${results && stats.faults > 0 ? 'text-red' : 'text-cyan'}`}>
                {results ? stats.faults : '--'}
              </span>
            </div>
            <div className="metric-card glass-panel">
              <span className="metric-label">PEAK EFFICIENCY DROP</span>
              <span className="metric-value text-yellow">{results ? `${stats.maxLoss}%` : '--'}</span>
            </div>
          </div>

          <div className="charts-grid">
            <div className="chart-card glass-panel">
              <h3 className="chart-title">ANOMALY DISTRIBUTION</h3>
              <div className="chart-container">
                {results ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 30 }}>
                      <Pie 
                        data={pieData} 
                        cx="50%" 
                        cy="35%" 
                        innerRadius={60} 
                        outerRadius={85} 
                        paddingAngle={3} 
                        dataKey="value" 
                        stroke="rgba(13, 22, 40, 0.8)"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} itemStyle={{color: '#00f0ff'}} />
                      <Legend 
                        verticalAlign="bottom" 
                        height={100} 
                        wrapperStyle={{ color: '#e2e8f0', fontFamily: 'Share Tech Mono', fontSize: '0.85rem', lineHeight: '1.4' }} 
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="empty-state">
                    <span className="empty-icon-svg">◷</span>
                    <p>AWAITING TELEMETRY...</p>
                  </div>
                )}
              </div>
            </div>

            <div className="chart-card glass-panel">
              <h3 className="chart-title">EST. POWER LOSS PER TARGET</h3>
              <div className="chart-container">
                {results ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData} margin={{ top: 20, right: 30, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0, 240, 255, 0.2)" />
                      <XAxis dataKey="name" tick={{fontSize: 12, fill: '#00f0ff', fontFamily: 'Share Tech Mono'}} tickLine={false} axisLine={false} />
                      <YAxis tick={{fontSize: 12, fill: '#00f0ff', fontFamily: 'Share Tech Mono'}} tickLine={false} axisLine={false} unit="%" />
                      <Tooltip contentStyle={tooltipStyle} cursor={{fill: 'rgba(0, 240, 255, 0.1)'}} />
                      <Bar dataKey="loss" fill="#00f0ff" radius={[4, 4, 0, 0]} barSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="empty-state">
                    <span className="empty-icon-svg">▤</span>
                    <p>AWAITING TELEMETRY...</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="report-container">
        <div ref={reportRef} className="card glass-panel">
          <h2 className="section-title glow-text">DIAGNOSTIC LOG</h2>
          {!results ? (
             <div className="empty-state large-empty">
               <p>INITIALIZE SCAN TO GENERATE LOG.</p>
             </div>
          ) : (
            <div className="report-list">
              {results.map((result, index) => (
                <div key={index} className="data-card cyber-border">
                  <div className="data-header">
                    <h3>TARGET_{index + 1} <span className="filename-text">[{result.filename}]</span></h3>
                    <span className={`status-badge ${result.Severity !== 'None' && result.Severity !== 'Safe' ? 'alert' : 'safe'}`}>
                      {result.Severity === 'None' || result.Severity === 'Safe' ? 'OPTIMAL' : 'COMPROMISED'}
                    </span>
                  </div>
                  <div className="cyber-table-wrapper">
                    <div className="cyber-row"><span className="label">Anomalous Signature:</span> <span className="data text-cyan font-bold">{result.Fault_Detected}</span></div>
                    <div className="cyber-row"><span className="label">Severity Index:</span> <span className="data">{result.Severity}</span></div>
                    <div className="cyber-row"><span className="label">AI Confidence:</span> <span className="data">{result.Confidence_Percentage}</span></div>
                    <div className="cyber-row"><span className="label">Power Degradation:</span> <span className="data text-yellow font-bold">{result.Efficiency_Loss_Estimate}</span></div>
                    <div className="cyber-row"><span className="label">Est. Remediation Cost:</span> <span className="data">{result.Repair_Cost_Estimate}</span></div>
                  </div>
                  <div className="suggestion-box">
                    <span className="label text-cyan">RECOMMENDED ACTION:</span>
                    <p>{result.Maintenance_Suggestion}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default App