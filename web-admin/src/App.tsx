import { useState, useEffect, useMemo } from 'react';
import './index.css';

// --- MOCK DATA ---
const MOCK_ATTENDANCE = [
  { id: 1, doc_date: '2026-04-02', yearStr: '2026', monthStr: '04', dayStr: '02', department: 'Computer Science', studentYear: '2nd Year', semester: 'Semester 4', present: 142, total: 150 },
  { id: 2, doc_date: '2026-04-02', yearStr: '2026', monthStr: '04', dayStr: '02', department: 'Physics', studentYear: '1st Year', semester: 'Semester 2', present: 85, total: 100 },
  { id: 3, doc_date: '2026-04-01', yearStr: '2026', monthStr: '04', dayStr: '01', department: 'Mechanical', studentYear: '3rd Year', semester: 'Semester 6', present: 110, total: 120 },
  { id: 4, doc_date: '2025-10-15', yearStr: '2025', monthStr: '10', dayStr: '15', department: 'Computer Science', studentYear: '4th Year', semester: 'Semester 8', present: 190, total: 200 },
  { id: 5, doc_date: '2026-03-10', yearStr: '2026', monthStr: '03', dayStr: '10', department: 'Physics', studentYear: '2nd Year', semester: 'Semester 4', present: 95, total: 100 },
];

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinCode, setPinCode] = useState('');
  const [status, setStatus] = useState<{msg: string, type: 'success' | 'error'} | null>(null);

  // --- FILTERS STATE ---
  const [filterYear, setFilterYear] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterDay, setFilterDay] = useState('');
  const [exactDate, setExactDate] = useState('');
  
  const [filterSemesterYear, setFilterSemesterYear] = useState('');
  const [filterSemester, setFilterSemester] = useState('');

  // Security Intercept to block closing the tab while still authenticated
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isAuthenticated) {
        e.preventDefault();
        e.returnValue = ''; // Setting this throws the browser's "Are you sure you want to leave?" prompt
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isAuthenticated]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinCode === '123456') {
      setIsAuthenticated(true);
      setPinCode('');
      setStatus(null);
    } else {
      setStatus({ msg: "INVALID 2FA TOKEN RECORDED", type: "error" });
    }
  };

  // --- FILTER LOGIC ---
  const filteredData = useMemo(() => {
    return MOCK_ATTENDANCE.filter(record => {
      // 1. Exact Date Overrides Year/Month/Day if provided
      if (exactDate) {
        if (record.doc_date !== exactDate) return false;
      } else {
        // Evaluate partial Year/Month/Day
        if (filterYear && record.yearStr !== filterYear) return false;
        if (filterMonth && record.monthStr !== filterMonth.padStart(2, '0')) return false;
        if (filterDay && record.dayStr !== filterDay.padStart(2, '0')) return false;
      }

      // 2. Department & Semester filters
      if (filterSemesterYear && record.studentYear !== filterSemesterYear) return false;
      if (filterSemester && record.semester !== filterSemester) return false;

      return true;
    });
  }, [filterYear, filterMonth, filterDay, exactDate, filterSemesterYear, filterSemester]);

  // Aggregate computations
  const totalStudents = filteredData.reduce((acc, curr) => acc + curr.total, 0);
  const totalPresent = filteredData.reduce((acc, curr) => acc + curr.present, 0);
  const collegePercentage = totalStudents === 0 ? 0 : Math.round((totalPresent / totalStudents) * 100);

  if (!isAuthenticated) {
    return (
      <div className="container auth-container">
        <div className="glass-panel" style={{ width: '100%', maxWidth: '500px' }}>
          <h1>RESTRICTED ZONE</h1>
          <p>Please enter your 6-digit Authenticator Token to proceed.</p>
          
          <form onSubmit={handleLogin}>
            <input 
              type="password" 
              maxLength={6}
              className="auth-input" 
              placeholder="000000"
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
            />
            {status && <div className={`status ${status.type}`} style={{marginBottom: 20}}>{status.msg}</div>}
            <button type="submit" className="btn" style={{width: '100%'}}>Verify Authorization</button>
          </form>
          <p style={{marginTop: 20, fontSize: 12}}>*Mock Demo: Enter 123456</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="auth-header">
        <div>
          <h1>College Analytics Dashboard</h1>
          <p>Real-time attendance aggregation across departments.</p>
        </div>
        <button className="btn" style={{background: '#EF4444', color: '#FFF'}} onClick={() => setIsAuthenticated(false)}>
          Log Out Session
        </button>
      </div>

      <div className="glass-panel" style={{marginBottom: '30px'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
           <h2>Query Filters</h2>
           <button className="btn" style={{background: '#334155', color: '#FFF'}} onClick={() => {
              setFilterYear(''); setFilterMonth(''); setFilterDay(''); setExactDate('');
              setFilterSemesterYear(''); setFilterSemester('');
           }}>Clear Fields</button>
        </div>
        
        <div style={{display: 'flex', gap: '15px', flexWrap: 'wrap'}}>
          {/* Time Filters */}
          <div style={{flex: 1, minWidth: '250px', padding: '15px', background: 'rgba(0,0,0,0.2)', borderRadius: '12px'}}>
            <p style={{color: '#00E5FF', fontWeight: 'bold', marginBottom: '10px'}}>Time Parameters</p>
            <div style={{display: 'flex', gap: '10px', marginBottom: '10px'}}>
              <input type="text" placeholder="Year (e.g. 2026)" value={filterYear} onChange={(e) => {setFilterYear(e.target.value); setExactDate('');}} style={inputStyle} />
              <input type="text" placeholder="Month (e.g. 04)" value={filterMonth} onChange={(e) => {setFilterMonth(e.target.value); setExactDate('');}} style={inputStyle} />
              <input type="text" placeholder="Day (e.g. 02)" value={filterDay} onChange={(e) => {setFilterDay(e.target.value); setExactDate('');}} style={inputStyle} />
            </div>
            <p style={{color: '#94A3B8', fontSize: '12px', marginBottom: '10px'}}>OR exact date search:</p>
            <input type="date" value={exactDate} onChange={(e) => {setExactDate(e.target.value); setFilterYear(''); setFilterMonth(''); setFilterDay('');}} style={inputStyle} />
          </div>

          {/* Academic Filters */}
          <div style={{flex: 1, minWidth: '250px', padding: '15px', background: 'rgba(0,0,0,0.2)', borderRadius: '12px'}}>
             <p style={{color: '#00E5FF', fontWeight: 'bold', marginBottom: '10px'}}>Academic Variables</p>
             <select value={filterSemesterYear} onChange={(e) => setFilterSemesterYear(e.target.value)} style={inputStyle}>
                <option value="">All Years</option>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
             </select>
             <select value={filterSemester} onChange={(e) => setFilterSemester(e.target.value)} style={{...inputStyle, marginTop: '10px'}}>
                <option value="">All Semesters</option>
                <option value="Semester 1">Semester 1</option>
                <option value="Semester 2">Semester 2</option>
                <option value="Semester 3">Semester 3</option>
                <option value="Semester 4">Semester 4</option>
                <option value="Semester 5">Semester 5</option>
                <option value="Semester 6">Semester 6</option>
                <option value="Semester 7">Semester 7</option>
                <option value="Semester 8">Semester 8</option>
             </select>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="glass-panel" style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
           <h2>College Attendance</h2>
           <h1 style={{fontSize: '5rem', color: collegePercentage < 75 ? '#F87171' : '#4ADE80', margin: '20px 0'}}>
             {collegePercentage}%
           </h1>
           <p>Total Aggregate Present: {totalPresent} / {totalStudents}</p>
        </div>

        <div className="glass-panel">
          <h2>Department Breakdown</h2>
          <table>
            <thead>
              <tr>
                <th>Department</th>
                <th>Year & Sem</th>
                <th>Target Date</th>
                <th>Attendance %</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.length === 0 ? (
                <tr><td colSpan={4} style={{textAlign: 'center', padding: '20px'}}>No data found for these filters.</td></tr>
              ) : (
                filteredData.map(record => {
                  const perc = Math.round((record.present / record.total) * 100);
                  return (
                    <tr key={record.id}>
                      <td style={{fontWeight: 'bold', color: '#FFF'}}>{record.department}</td>
                      <td>{record.studentYear} - {record.semester}</td>
                      <td>{record.doc_date}</td>
                      <td>
                        <span style={{color: perc < 75 ? '#F87171' : '#4ADE80'}}>
                          {perc}% 
                        </span> 
                        <span style={{fontSize: '12px', color: '#64748B', marginLeft: '8px'}}>({record.present}/{record.total})</span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      
    </div>
  );
}

const inputStyle = {
  flex: 1,
  padding: '12px',
  borderRadius: '8px',
  border: '1px solid var(--neon)',
  background: 'rgba(0,0,0,0.5)',
  color: '#FFF',
  width: '100%'
};

export default App;
