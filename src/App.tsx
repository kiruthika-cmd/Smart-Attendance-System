import React, { useState, useEffect, useRef, ReactNode, FormEvent, ChangeEvent } from 'react';
import { 
  Users, 
  Calendar, 
  LayoutDashboard, 
  UserPlus, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Image as ImageIcon,
  Sparkles,
  Loader2,
  Camera,
  Upload,
  ChevronRight,
  Search,
  Pencil,
  Trash2,
  AlertCircle,
  FileText,
  Menu,
  LogOut,
  X,
  Scan,
  Check,
  TrendingUp,
  PieChart as PieChartIcon,
  BarChart3
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Webcam from 'react-webcam';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell,
  AreaChart,
  Area
} from 'recharts';
import { identifyStudent } from './services/faceRecognitionService';
import { editImageWithGemini } from './services/geminiService';

// Types
interface User {
  id: number;
  username: string;
  role: 'admin' | 'teacher' | 'student';
  studentId?: number;
}

interface Student {
  id: number;
  name: string;
  registerNumber: string;
  email: string;
  department: string;
  year: string;
  photo?: string;
}

interface AttendanceRecord {
  id: number;
  studentId: number;
  name: string;
  registerNumber: string;
  date: string;
  status: 'Present' | 'Absent' | 'Late' | 'Not Marked';
  timestamp?: string;
}

const PERIODS = [
  { id: 1, label: "Period 1", time: "09:00 AM - 09:50 AM" },
  { id: 2, label: "Period 2", time: "09:50 AM - 10:40 AM" },
  { id: 3, label: "Break", time: "10:40 AM - 10:55 AM" },
  { id: 4, label: "Period 3", time: "10:55 AM - 11:50 AM" },
  { id: 5, label: "Period 4", time: "11:50 AM - 12:35 PM" },
  { id: 6, label: "Lunch Break", time: "12:35 PM - 01:30 PM" },
  { id: 7, label: "Period 5", time: "01:30 PM - 02:20 PM" },
  { id: 8, label: "Period 6", time: "02:20 PM - 03:10 PM" },
  { id: 9, label: "Period 7", time: "03:10 PM - 04:00 PM" },
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'students' | 'attendance' | 'reports' | 'ai-editor' | 'analytics'>('dashboard');
  const [students, setStudents] = useState<Student[]>([]);
  const [stats, setStats] = useState({ 
    totalStudents: 0, 
    presentToday: 0, 
    absentToday: 0, 
    attendancePercentage: 0 
  });
  const [analytics, setAnalytics] = useState<any>(null);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isFaceScannerOpen, setIsFaceScannerOpen] = useState(false);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [studentsRes, statsRes, recentRes, analyticsRes] = await Promise.all([
        fetch('/api/students'),
        fetch('/api/stats'),
        fetch('/api/recent-activity'),
        fetch('/api/analytics')
      ]);
      const studentsData = await studentsRes.json();
      const statsData = await statsRes.json();
      const recentData = await recentRes.json();
      const analyticsData = await analyticsRes.json();
      setStudents(studentsData);
      setStats(statsData);
      setRecentActivity(Array.isArray(recentData) ? recentData : []);
      setAnalytics(analyticsData);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  const canAccess = (tab: string) => {
    if (user.role === 'admin') return true;
    if (user.role === 'teacher') return ['dashboard', 'students', 'attendance', 'reports', 'analytics'].includes(tab);
    if (user.role === 'student') return ['dashboard', 'reports', 'analytics'].includes(tab);
    return false;
  };

  const SidebarContent = () => (
    <>
      <div className="p-6">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
              <CheckCircle2 size={24} />
            </div>
            <h1 className="font-bold text-xl tracking-tight">SmartAttend</h1>
          </div>
          <button 
            onClick={() => setIsMobileMenuOpen(false)}
            className="lg:hidden p-2 text-slate-400 hover:bg-slate-50 rounded-lg"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="space-y-1">
          {canAccess('dashboard') && (
            <NavItem 
              active={activeTab === 'dashboard'} 
              onClick={() => { setActiveTab('dashboard'); setIsMobileMenuOpen(false); }}
              icon={<LayoutDashboard size={20} />}
              label="Dashboard"
            />
          )}
          {canAccess('students') && (
            <NavItem 
              active={activeTab === 'students'} 
              onClick={() => { setActiveTab('students'); setIsMobileMenuOpen(false); }}
              icon={<Users size={20} />}
              label="Students"
            />
          )}
          {canAccess('attendance') && (
            <NavItem 
              active={activeTab === 'attendance'} 
              onClick={() => { setActiveTab('attendance'); setIsMobileMenuOpen(false); }}
              icon={<Calendar size={20} />}
              label="Attendance"
            />
          )}
          {canAccess('reports') && (
            <NavItem 
              active={activeTab === 'reports'} 
              onClick={() => { setActiveTab('reports'); setIsMobileMenuOpen(false); }}
              icon={<FileText size={20} />}
              label="Reports"
            />
          )}
          {canAccess('analytics') && (
            <NavItem 
              active={activeTab === 'analytics'} 
              onClick={() => { setActiveTab('analytics'); setIsMobileMenuOpen(false); }}
              icon={<BarChart3 size={20} />}
              label="Analytics"
            />
          )}
          {canAccess('ai-editor') && (
            <NavItem 
              active={activeTab === 'ai-editor'} 
              onClick={() => { setActiveTab('ai-editor'); setIsMobileMenuOpen(false); }}
              icon={<Sparkles size={20} />}
              label="AI Photo Lab"
            />
          )}
        </nav>
      </div>

      <div className="mt-auto p-6 border-t border-slate-100 space-y-4">
        <div className="bg-indigo-50 rounded-2xl p-4">
          <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider mb-1">Signed in as</p>
          <p className="text-sm text-slate-900 font-bold capitalize">{user.role}</p>
          <p className="text-xs text-slate-500">@{user.username}</p>
        </div>
        <button 
          onClick={() => setUser(null)}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-rose-600 hover:bg-rose-50 transition-all font-medium"
        >
          <LogOut size={20} />
          Logout
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col lg:flex-row text-slate-900 font-sans">
      {/* Mobile Header */}
      <header className="lg:hidden bg-white border-b border-slate-200 p-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-md">
            <CheckCircle2 size={18} />
          </div>
          <h1 className="font-bold text-lg tracking-tight">SmartAttend</h1>
        </div>
        <button 
          onClick={() => setIsMobileMenuOpen(true)}
          className="p-2 text-slate-600 hover:bg-slate-50 rounded-lg"
        >
          <Menu size={24} />
        </button>
      </header>

      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex w-64 bg-white border-r border-slate-200 flex-col sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Sidebar - Mobile Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
            />
            <motion.aside 
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 w-72 bg-white z-50 lg:hidden flex flex-col shadow-2xl"
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 p-4 lg:p-8 overflow-y-auto">
        <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-8">
          <div>
            <h2 className="text-xl lg:text-2xl font-bold text-slate-900 capitalize">{activeTab.replace('-', ' ')}</h2>
            <p className="text-sm text-slate-500">Manage your classroom efficiently</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative flex-1 md:flex-none">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Search..." 
                className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all w-full md:w-64"
              />
            </div>
            <div className="w-10 h-10 rounded-full bg-slate-200 border-2 border-white shadow-sm overflow-hidden flex-shrink-0">
              <img src="https://picsum.photos/seed/admin/100/100" alt="Admin" referrerPolicy="no-referrer" />
            </div>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard 
                  label="Total Students" 
                  value={stats.totalStudents} 
                  icon={<Users className="text-indigo-600" />}
                  trend="Registered students"
                />
                <StatCard 
                  label="Present Today" 
                  value={stats.presentToday} 
                  icon={<CheckCircle2 className="text-emerald-600" />}
                  trend="In attendance"
                />
                <StatCard 
                  label="Absent Today" 
                  value={stats.absentToday} 
                  icon={<XCircle className="text-rose-600" />}
                  trend="Not in class"
                />
                <StatCard 
                  label="Attendance Rate" 
                  value={`${stats.attendancePercentage}%`} 
                  icon={<Clock className="text-amber-600" />}
                  trend="Overall percentage"
                />
              </div>

              {analytics && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-bold flex items-center gap-2">
                        <TrendingUp size={20} className="text-indigo-600" />
                        Attendance Trends
                      </h3>
                      <span className="text-xs text-slate-400">Last 7 Days</span>
                    </div>
                    <div className="h-[300px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={analytics.trends}>
                          <defs>
                            <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.1}/>
                              <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                          <XAxis 
                            dataKey="date" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fontSize: 10, fill: '#94A3B8' }}
                            tickFormatter={(str) => str.split('-').slice(1).join('/')}
                          />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94A3B8' }} />
                          <Tooltip 
                            contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                          />
                          <Area 
                            type="monotone" 
                            dataKey="present" 
                            stroke="#4F46E5" 
                            fillOpacity={1} 
                            fill="url(#colorPresent)" 
                            strokeWidth={3}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-bold flex items-center gap-2">
                        <BarChart3 size={20} className="text-emerald-600" />
                        Department Status
                      </h3>
                      <span className="text-xs text-slate-400">Today's Snapshot</span>
                    </div>
                    <div className="h-[300px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.deptStats} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F5F9" />
                          <XAxis type="number" hide />
                          <YAxis 
                            dataKey="department" 
                            type="category" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fontSize: 10, fill: '#64748B', fontWeight: 600 }}
                            width={100}
                          />
                          <Tooltip 
                            cursor={{ fill: '#F8FAFC' }}
                            contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                          />
                          <Bar dataKey="present" fill="#10B981" radius={[0, 4, 4, 0]} barSize={20} />
                          <Bar dataKey="absent" fill="#F43F5E" radius={[0, 4, 4, 0]} barSize={20} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm lg:col-span-2">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-bold flex items-center gap-2">
                        <PieChartIcon size={20} className="text-amber-600" />
                        Overall Status Distribution
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 items-center">
                      <div className="h-[250px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={analytics.statusDist}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey="value"
                            >
                              {analytics.statusDist.map((entry: any, index: number) => (
                                <Cell key={`cell-${index}`} fill={
                                  entry.name === 'Present' ? '#10B981' : 
                                  entry.name === 'Absent' ? '#F43F5E' : '#F59E0B'
                                } />
                              ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="space-y-4">
                        {analytics.statusDist.map((item: any) => (
                          <div key={item.name} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                            <div className="flex items-center gap-3">
                              <div className={`w-3 h-3 rounded-full ${
                                item.name === 'Present' ? 'bg-emerald-500' : 
                                item.name === 'Absent' ? 'bg-rose-500' : 'bg-amber-500'
                              }`} />
                              <span className="font-semibold text-slate-700">{item.name}</span>
                            </div>
                            <span className="text-slate-500 font-mono">{item.value} records</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                <h3 className="text-lg font-bold mb-6">Recent Activity</h3>
                <div className="space-y-4">
                  {recentActivity.length > 0 ? (
                    recentActivity.map((activity) => (
                      <div key={activity.id} className="flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl bg-slate-100 overflow-hidden border border-slate-200">
                            <img 
                              src={activity.photo || `https://picsum.photos/seed/${activity.registerNumber}/100/100`} 
                              alt={activity.name} 
                              referrerPolicy="no-referrer" 
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <p className="font-semibold">{activity.name}</p>
                            <p className="text-xs text-slate-500">
                              Marked <span className={activity.status === 'Present' ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>{activity.status}</span> • {activity.date} {activity.timestamp ? `at ${new Date(activity.timestamp.replace(' ', 'T') + 'Z').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="text-slate-300" size={20} />
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-slate-400 text-sm italic">No recent attendance activity</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'students' && (
            <motion.div 
              key="students"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <StudentList students={students} onRefresh={fetchData} />
            </motion.div>
          )}

          {activeTab === 'attendance' && (
            <motion.div 
              key="attendance"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <AttendanceMarker students={students} onRefresh={fetchData} />
            </motion.div>
          )}

          {activeTab === 'reports' && (
            <motion.div 
              key="reports"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <AttendanceReport students={students} />
            </motion.div>
          )}

          {activeTab === 'analytics' && (
            <motion.div 
              key="analytics"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-slate-900">Advanced Analytics</h3>
                <div className="flex gap-2">
                  <div className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-500">
                    Academic Year: 2023-24
                  </div>
                </div>
              </div>

              {analytics ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <h4 className="text-lg font-bold text-slate-900">Attendance Trends</h4>
                        <p className="text-sm text-slate-500">Daily presence volume for the last 7 days</p>
                      </div>
                      <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-600">
                        <TrendingUp size={24} />
                      </div>
                    </div>
                    <div className="h-[350px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={analytics.trends}>
                          <defs>
                            <linearGradient id="colorPresentAnalytics" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.1}/>
                              <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                          <XAxis 
                            dataKey="date" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fontSize: 12, fill: '#94A3B8' }}
                            tickFormatter={(str) => {
                              const d = new Date(str);
                              return d.toLocaleDateString('en-US', { weekday: 'short' });
                            }}
                          />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94A3B8' }} />
                          <Tooltip 
                            contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                          />
                          <Area 
                            type="monotone" 
                            dataKey="present" 
                            stroke="#4F46E5" 
                            fillOpacity={1} 
                            fill="url(#colorPresentAnalytics)" 
                            strokeWidth={4}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <h4 className="text-lg font-bold text-slate-900">Departmental Performance</h4>
                        <p className="text-sm text-slate-500">Attendance breakdown by department</p>
                      </div>
                      <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600">
                        <BarChart3 size={24} />
                      </div>
                    </div>
                    <div className="h-[350px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.deptStats} layout="vertical" margin={{ left: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F5F9" />
                          <XAxis type="number" hide />
                          <YAxis 
                            dataKey="department" 
                            type="category" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fontSize: 12, fill: '#64748B', fontWeight: 600 }}
                            width={120}
                          />
                          <Tooltip 
                            cursor={{ fill: '#F8FAFC' }}
                            contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                          />
                          <Bar dataKey="present" name="Present" fill="#10B981" radius={[0, 8, 8, 0]} barSize={24} />
                          <Bar dataKey="absent" name="Absent" fill="#F43F5E" radius={[0, 8, 8, 0]} barSize={24} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm lg:col-span-2">
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <h4 className="text-lg font-bold text-slate-900">Overall Status Distribution</h4>
                        <p className="text-sm text-slate-500">Cumulative attendance status metrics</p>
                      </div>
                      <div className="p-3 bg-amber-50 rounded-2xl text-amber-600">
                        <PieChartIcon size={24} />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
                      <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={analytics.statusDist}
                              cx="50%"
                              cy="50%"
                              innerRadius={80}
                              outerRadius={110}
                              paddingAngle={8}
                              dataKey="value"
                            >
                              {analytics.statusDist.map((entry: any, index: number) => (
                                <Cell key={`cell-${index}`} fill={
                                  entry.name === 'Present' ? '#10B981' : 
                                  entry.name === 'Absent' ? '#F43F5E' : '#F59E0B'
                                } />
                              ))}
                            </Pie>
                            <Tooltip 
                              contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="space-y-6">
                        {analytics.statusDist.map((item: any) => (
                          <div key={item.name} className="group p-6 bg-slate-50 rounded-[2rem] hover:bg-white hover:shadow-xl hover:shadow-slate-100 transition-all border border-transparent hover:border-slate-100">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className={`w-4 h-4 rounded-full shadow-sm ${
                                  item.name === 'Present' ? 'bg-emerald-500' : 
                                  item.name === 'Absent' ? 'bg-rose-500' : 'bg-amber-500'
                                }`} />
                                <div>
                                  <p className="font-bold text-slate-900">{item.name}</p>
                                  <p className="text-xs text-slate-500">Total recorded instances</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-2xl font-black text-slate-900">{item.value}</p>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Records</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 bg-white rounded-[3rem] border border-dashed border-slate-200">
                  <Loader2 className="animate-spin text-indigo-600 mb-4" size={40} />
                  <p className="text-slate-500 font-medium">Crunching the numbers...</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'ai-editor' && (
            <motion.div 
              key="ai-editor"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <AIImageEditor />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [view, setView] = useState<'login' | 'forgot' | 'reset'>('login');
  
  // Forgot Password States
  const [forgotUsername, setForgotUsername] = useState('');
  const [registerNumber, setRegisterNumber] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetUserId, setResetUserId] = useState<number | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoggingIn(true);

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      if (res.ok) {
        const user = await res.json();
        onLogin(user);
      } else {
        const data = await res.json();
        setError(data.error || 'Login failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoggingIn(true);

    try {
      const res = await fetch('/api/reset-password/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: forgotUsername, registerNumber })
      });

      if (res.ok) {
        const data = await res.json();
        setResetUserId(data.userId);
        setView('reset');
      } else {
        const data = await res.json();
        setError(data.error || 'Verification failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoggingIn(true);
    try {
      const res = await fetch('/api/reset-password/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: resetUserId, newPassword })
      });

      if (res.ok) {
        alert('Password reset successful! Please login with your new password.');
        setView('login');
        setForgotUsername('');
        setRegisterNumber('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        const data = await res.json();
        setError(data.error || 'Reset failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="bg-white rounded-[2rem] p-10 shadow-2xl shadow-slate-200 border border-slate-100">
          <div className="flex flex-col items-center mb-10">
            <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-200 mb-6">
              <CheckCircle2 size={32} />
            </div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">SmartAttend</h1>
            <p className="text-slate-500 mt-2">
              {view === 'login' ? 'Sign in to your account' : 
               view === 'forgot' ? 'Reset your password' : 'Set new password'}
            </p>
          </div>

          {view === 'login' && (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Username</label>
                <input 
                  required
                  type="text" 
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all"
                  placeholder="Enter your username"
                />
              </div>
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-semibold text-slate-700">Password</label>
                  <button 
                    type="button"
                    onClick={() => setView('forgot')}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-700"
                  >
                    Forgot Password?
                  </button>
                </div>
                <input 
                  required
                  type="password" 
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all"
                  placeholder="••••••••"
                />
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-600 text-sm font-medium"
                >
                  <XCircle size={18} />
                  {error}
                </motion.div>
              )}

              <button 
                disabled={isLoggingIn}
                type="submit"
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-xl shadow-indigo-100 flex items-center justify-center gap-2"
              >
                {isLoggingIn ? <Loader2 className="animate-spin" size={20} /> : 'Sign In'}
              </button>
            </form>
          )}

          {view === 'forgot' && (
            <form onSubmit={handleVerify} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Username</label>
                <input 
                  required
                  type="text" 
                  value={forgotUsername}
                  onChange={e => setForgotUsername(e.target.value)}
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all"
                  placeholder="Enter your username"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Register Number (Students Only)</label>
                <input 
                  required
                  type="text" 
                  value={registerNumber}
                  onChange={e => setRegisterNumber(e.target.value)}
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all"
                  placeholder="e.g. 23CS001"
                />
                <p className="text-[10px] text-slate-400 mt-2">Teachers and Admins can skip register number if not applicable.</p>
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-600 text-sm font-medium"
                >
                  <XCircle size={18} />
                  {error}
                </motion.div>
              )}

              <div className="flex gap-3">
                <button 
                  type="button"
                  onClick={() => setView('login')}
                  className="flex-1 py-4 border border-slate-200 text-slate-600 rounded-2xl font-bold hover:bg-slate-50 transition-all"
                >
                  Back
                </button>
                <button 
                  disabled={isLoggingIn}
                  type="submit"
                  className="flex-[2] py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-xl shadow-indigo-100 flex items-center justify-center gap-2"
                >
                  {isLoggingIn ? <Loader2 className="animate-spin" size={20} /> : 'Verify Identity'}
                </button>
              </div>
            </form>
          )}

          {view === 'reset' && (
            <form onSubmit={handleReset} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">New Password</label>
                <input 
                  required
                  type="password" 
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all"
                  placeholder="••••••••"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Confirm New Password</label>
                <input 
                  required
                  type="password" 
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all"
                  placeholder="••••••••"
                />
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-600 text-sm font-medium"
                >
                  <XCircle size={18} />
                  {error}
                </motion.div>
              )}

              <button 
                disabled={isLoggingIn}
                type="submit"
                className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-xl shadow-emerald-100 flex items-center justify-center gap-2"
              >
                {isLoggingIn ? <Loader2 className="animate-spin" size={20} /> : 'Reset Password'}
              </button>
            </form>
          )}

          <div className="mt-10 pt-8 border-t border-slate-50 text-center">
            <p className="text-xs text-slate-400 uppercase tracking-widest font-bold mb-4">Demo Credentials</p>
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2 bg-slate-50 rounded-xl">
                <p className="text-[10px] font-bold text-slate-500">ADMIN</p>
                <p className="text-[10px] text-slate-400">admin / password123</p>
              </div>
              <div className="p-2 bg-slate-50 rounded-xl">
                <p className="text-[10px] font-bold text-slate-500">TEACHER</p>
                <p className="text-[10px] text-slate-400">teacher / password123</p>
              </div>
              <div className="p-2 bg-slate-50 rounded-xl">
                <p className="text-[10px] font-bold text-slate-500">STUDENT</p>
                <p className="text-[10px] text-slate-400">student / password123</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function NavItem({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
        active 
          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100' 
          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
      }`}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  );
}

function StatCard({ label, value, icon, trend }: { label: string, value: string | number, icon: ReactNode, trend: string }) {
  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
      <div className="flex justify-between items-start mb-4">
        <div className="p-3 bg-slate-50 rounded-2xl">
          {icon}
        </div>
        <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Live</span>
      </div>
      <p className="text-3xl font-bold text-slate-900 mb-1">{value}</p>
      <p className="text-sm text-slate-500 mb-3">{label}</p>
      <div className="pt-3 border-t border-slate-50">
        <p className="text-xs text-slate-400 italic">{trend}</p>
      </div>
    </div>
  );
}

function StudentList({ students, onRefresh }: { students: Student[], onRefresh: () => void }) {
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formData, setFormData] = useState({ 
    name: '', 
    registerNumber: '', 
    email: '', 
    department: '', 
    year: '', 
    photo: '' 
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openAddModal = () => {
    setEditingStudent(null);
    setFormData({ name: '', registerNumber: '', email: '', department: '', year: '', photo: '' });
    setShowModal(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setFormData({ 
      name: student.name, 
      registerNumber: student.registerNumber, 
      email: student.email, 
      department: student.department || '', 
      year: student.year || '', 
      photo: student.photo || '' 
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const url = editingStudent ? `/api/students/${editingStudent.id}` : '/api/students';
    const method = editingStudent ? 'PUT' : 'POST';

    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    
    setShowModal(false);
    onRefresh();
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this student? All attendance records will also be removed.')) {
      await fetch(`/api/students/${id}`, { method: 'DELETE' });
      onRefresh();
    }
  };

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, photo: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold">Student Registration</h3>
        <button 
          onClick={openAddModal}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100"
        >
          <UserPlus size={18} />
          <span>Register Student</span>
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-bottom border-slate-100">
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Reg Number</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Dept & Year</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Email</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((student) => (
                <tr key={student.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
                        <img src={student.photo || `https://picsum.photos/seed/${student.registerNumber}/100/100`} alt={student.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      </div>
                      <span className="font-medium text-slate-900">{student.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600 font-mono text-sm">{student.registerNumber}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-sm text-slate-700 font-medium">{student.department}</span>
                      <span className="text-xs text-slate-400">{student.year} Year</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600 text-sm">{student.email}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => openEditModal(student)}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Pencil size={18} />
                      </button>
                      <button 
                        onClick={() => handleDelete(student.id)}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-[2.5rem] p-8 w-full max-w-2xl shadow-2xl overflow-y-auto max-h-[90vh]"
          >
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-2xl font-bold">{editingStudent ? 'Edit Student' : 'Register New Student'}</h3>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                <XCircle size={24} className="text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex flex-col md:flex-row gap-8">
                <div className="flex-shrink-0">
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-32 h-32 rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition-all overflow-hidden"
                  >
                    {formData.photo ? (
                      <img src={formData.photo} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <>
                        <Camera className="text-slate-300 mb-2" size={24} />
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Photo</span>
                      </>
                    )}
                  </div>
                  <input type="file" ref={fileInputRef} onChange={handlePhotoUpload} className="hidden" accept="image/*" />
                </div>

                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Full Name</label>
                    <input 
                      required
                      type="text" 
                      value={formData.name}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 outline-none"
                      placeholder="John Doe"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Register Number</label>
                    <input 
                      required
                      type="text" 
                      value={formData.registerNumber}
                      onChange={e => setFormData({...formData, registerNumber: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 outline-none"
                      placeholder="REG2024001"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Email</label>
                    <input 
                      required
                      type="email" 
                      value={formData.email}
                      onChange={e => setFormData({...formData, email: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 outline-none"
                      placeholder="john@example.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Department</label>
                    <select 
                      required
                      value={formData.department}
                      onChange={e => setFormData({...formData, department: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 outline-none appearance-none"
                    >
                      <option value="">Select Dept</option>
                      <option value="Cyber Security">Cyber Security</option>
                      <option value="CSE">Computer Science</option>
                      <option value="ECE">Electronics</option>
                      <option value="MECH">Mechanical</option>
                      <option value="CIVIL">Civil</option>
                      <option value="IT">Information Tech</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Year</label>
                    <select 
                      required
                      value={formData.year}
                      onChange={e => setFormData({...formData, year: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 outline-none appearance-none"
                    >
                      <option value="">Select Year</option>
                      <option value="I">I Year</option>
                      <option value="II">II Year</option>
                      <option value="III">III Year</option>
                      <option value="IV">IV Year</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-4 border border-slate-200 rounded-2xl font-bold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100"
                >
                  {editingStudent ? 'Update Student' : 'Complete Registration'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function AttendanceMarker({ students, onRefresh }: { students: Student[], onRefresh: () => void }) {
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [period, setPeriod] = useState(1);
  const [marking, setMarking] = useState<Record<number, 'Present' | 'Absent' | 'Late'>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const webcamRef = useRef<Webcam>(null);

  // Load existing attendance for the selected date and period
  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        const res = await fetch(`/api/attendance?date=${date}&period=${period}`);
        const data = await res.json();
        const newMarking: Record<number, 'Present' | 'Absent' | 'Late'> = {};
        if (Array.isArray(data)) {
          data.forEach((record: any) => {
            newMarking[record.studentId] = record.status;
          });
        }
        setMarking(newMarking);
      } catch (error) {
        console.error("Error fetching attendance:", error);
      }
    };
    fetchAttendance();
  }, [date, period]);

  const handleCheckboxChange = (studentId: number, status: 'Present' | 'Absent') => {
    setMarking(prev => ({
      ...prev,
      [studentId]: prev[studentId] === status ? undefined : status
    } as any));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const recordsToSave = Object.entries(marking)
        .filter(([_, status]) => !!status)
        .map(([studentId, status]) => ({
          studentId: parseInt(studentId),
          status
        }));

      if (recordsToSave.length === 0) {
        alert("Please mark attendance for at least one student.");
        setIsSaving(false);
        return;
      }

      const res = await fetch('/api/attendance/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: recordsToSave, date, period })
      });

      if (res.ok) {
        const data = await res.json();
        alert(data.message || "Attendance saved successfully!");
        onRefresh();
      } else {
        const data = await res.json();
        throw new Error(data.error || "Failed to save attendance.");
      }
    } catch (error: any) {
      alert(error.message || "Failed to save attendance.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleFaceScan = async () => {
    if (!webcamRef.current) return;
    
    const imageSrc = webcamRef.current.getScreenshot();
    if (imageSrc) {
      const studentId = await identifyStudent(imageSrc, students);
      if (studentId) {
        setMarking(prev => ({ ...prev, [studentId]: 'Present' }));
        const student = students.find(s => s.id === studentId);
        alert(`Face Recognized: ${student?.name} marked Present!`);
      } else {
        alert('Face not recognized. Please try again or mark manually.');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div>
          <h3 className="text-lg font-bold">Attendance Sheet</h3>
          <p className="text-sm text-slate-500">Mark daily presence for all students</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-col items-end mr-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Select Period</span>
            <select 
              value={period}
              onChange={e => setPeriod(parseInt(e.target.value))}
              className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-medium"
            >
              {PERIODS.map(p => (
                <option key={p.id} value={p.id}>{p.label} ({p.time})</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col items-end mr-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Select Date</span>
            <input 
              type="date" 
              value={date}
              onChange={e => setDate(e.target.value)}
              className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-medium"
            />
          </div>
          <button 
            onClick={() => setIsScanning(!isScanning)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all ${isScanning ? 'bg-rose-600 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
          >
            <Camera size={18} />
            {isScanning ? 'Stop Scan' : 'Face Scan'}
          </button>
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 bg-emerald-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle2 size={18} />}
            Save All
          </button>
        </div>
      </div>

      {isScanning && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xl max-w-md mx-auto"
        >
          <div className="relative rounded-2xl overflow-hidden border-4 border-indigo-600 shadow-inner">
            <Webcam
              audio={false}
              ref={webcamRef}
              screenshotFormat="image/jpeg"
              className="w-full h-auto"
              videoConstraints={{ facingMode: "user" }}
              mirrored={false}
              screenshotQuality={1}
              imageSmoothing={true}
              forceScreenshotSourceSize={false}
              disablePictureInPicture={true}
              onUserMedia={() => {}}
              onUserMediaError={() => {}}
            />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-48 h-48 border-2 border-indigo-400/50 rounded-full border-dashed animate-pulse" />
            </div>
          </div>
          <button 
            onClick={handleFaceScan}
            className="w-full mt-4 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 flex items-center justify-center gap-2"
          >
            <Scan size={20} />
            Capture & Identify
          </button>
          <p className="text-center text-xs text-slate-400 mt-3 italic">Position face in the center and click capture</p>
        </motion.div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Reg Number</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">Present</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">Absent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((student) => (
                <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
                        <img 
                          src={student.photo || `https://picsum.photos/seed/${student.registerNumber}/100/100`} 
                          alt={student.name} 
                          referrerPolicy="no-referrer" 
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="font-medium text-slate-900">{student.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600 font-mono text-sm">{student.registerNumber}</td>
                  <td className="px-6 py-4 text-center">
                    <label className="inline-flex items-center justify-center cursor-pointer">
                      <input 
                        type="checkbox"
                        className="w-5 h-5 rounded-lg border-slate-300 text-emerald-600 focus:ring-emerald-500/20 transition-all cursor-pointer"
                        checked={marking[student.id] === 'Present'}
                        onChange={() => handleCheckboxChange(student.id, 'Present')}
                      />
                    </label>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <label className="inline-flex items-center justify-center cursor-pointer">
                      <input 
                        type="checkbox"
                        className="w-5 h-5 rounded-lg border-slate-300 text-rose-600 focus:ring-rose-500/20 transition-all cursor-pointer"
                        checked={marking[student.id] === 'Absent'}
                        onChange={() => handleCheckboxChange(student.id, 'Absent')}
                      />
                    </label>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-end">
        <button 
          onClick={handleSave}
          disabled={isSaving || students.length === 0}
          className="flex items-center gap-2 bg-indigo-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSaving ? (
            <Loader2 className="animate-spin" size={20} />
          ) : (
            <CheckCircle2 size={20} />
          )}
          <span>Save Attendance</span>
        </button>
      </div>
    </div>
  );
}

function AttendanceReport({ students }: { students: Student[] }) {
  const [records, setRecords] = useState<(AttendanceRecord & { percentage: number })[]>([]);
  const [searchRoll, setSearchRoll] = useState('');
  const [filterDate, setFilterDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchReports();
  }, [filterDate, searchRoll]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterDate) params.append('date', filterDate);
      if (searchRoll) params.append('registerNumber', searchRoll);
      
      const res = await fetch(`/api/reports?${params.toString()}`);
      const data = await res.json();
      setRecords(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching reports:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">Attendance Reports</h3>
          <p className="text-sm text-slate-500">Analyze attendance patterns and history</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search Reg Number..." 
              value={searchRoll}
              onChange={e => setSearchRoll(e.target.value)}
              className="pl-10 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 w-48 text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Date</span>
            <input 
              type="date" 
              value={filterDate}
              onChange={e => setFilterDate(e.target.value)}
              className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm font-medium"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Reg Number</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">Status</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Attendance %</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Recorded At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <Loader2 className="animate-spin inline-block text-indigo-600 mb-2" size={32} />
                    <p className="text-slate-400 text-sm">Loading reports...</p>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <AlertCircle className="inline-block text-slate-300 mb-2" size={32} />
                    <p className="text-slate-400 text-sm">No records found for the selected criteria</p>
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <span className="font-medium text-slate-900">{record.name}</span>
                    </td>
                    <td className="px-6 py-4 text-slate-600 font-mono text-sm">{record.registerNumber}</td>
                    <td className="px-6 py-4 text-slate-500 text-sm">{record.date}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        record.status === 'Present' 
                          ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                          : record.status === 'Absent'
                          ? 'bg-rose-50 text-rose-600 border border-rose-100'
                          : 'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}>
                        {record.status === 'Not Marked' ? 'Attendance Not Marked' : record.status}
                      </span>
                      {record.status === 'Not Marked' && (
                        <p className="text-[9px] text-rose-500 mt-1 font-medium animate-pulse">
                          What about this student?
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-indigo-600 rounded-full" 
                            style={{ width: `${Math.round(record.percentage)}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-slate-700 w-8">
                          {Math.round(record.percentage)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex flex-col items-end">
                        <span className="text-[10px] font-mono text-slate-500">
                          {record.timestamp ? new Date(record.timestamp.replace(' ', 'T') + 'Z').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                        </span>
                        <span className="text-[9px] text-slate-400">
                          {record.timestamp ? new Date(record.timestamp.replace(' ', 'T') + 'Z').toLocaleDateString() : ''}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function AIImageEditor() {
  const [image, setImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEdit = async () => {
    if (!image || !prompt) return;
    setIsProcessing(true);
    try {
      const editedImage = await editImageWithGemini(image, prompt);
      setResult(editedImage);
    } catch (error) {
      alert("Failed to edit image. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="bg-indigo-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-100 relative overflow-hidden">
        <div className="relative z-10">
          <h3 className="text-2xl font-bold mb-2">AI Photo Lab</h3>
          <p className="text-indigo-100 max-w-lg">
            Enhance student profile photos or classroom images using natural language prompts. 
            Powered by Gemini 2.5 Flash Image.
          </p>
        </div>
        <Sparkles className="absolute right-8 top-1/2 -translate-y-1/2 text-indigo-400/30" size={120} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div 
            onClick={() => fileInputRef.current?.click()}
            className={`aspect-square rounded-3xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden bg-white ${
              image ? 'border-indigo-500' : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50'
            }`}
          >
            {image ? (
              <img src={image} alt="Original" className="w-full h-full object-cover" />
            ) : (
              <>
                <div className="p-4 bg-slate-50 rounded-2xl mb-4">
                  <Upload className="text-slate-400" size={32} />
                </div>
                <p className="font-medium text-slate-600">Click to upload photo</p>
                <p className="text-xs text-slate-400 mt-1">PNG, JPG up to 10MB</p>
              </>
            )}
          </div>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            className="hidden" 
            accept="image/*" 
          />
          
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
            <label className="block text-sm font-semibold text-slate-700 mb-3">What should I do?</label>
            <div className="relative">
              <textarea 
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                placeholder="e.g., 'Add a professional background', 'Make it look like a vintage photo', 'Remove the background'"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:bg-white transition-all min-h-[100px] resize-none"
              />
              <button 
                disabled={!image || !prompt || isProcessing}
                onClick={handleEdit}
                className="absolute bottom-3 right-3 p-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-100"
              >
                {isProcessing ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} />}
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="aspect-square rounded-3xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center overflow-hidden relative">
            {result ? (
              <img src={result} alt="Result" className="w-full h-full object-cover" />
            ) : (
              <div className="text-center p-8">
                <div className="p-4 bg-white rounded-2xl mb-4 inline-block shadow-sm">
                  <ImageIcon className="text-slate-300" size={32} />
                </div>
                <p className="text-slate-400 font-medium">AI Result Preview</p>
                <p className="text-xs text-slate-300 mt-2">Your edited photo will appear here</p>
              </div>
            )}
            
            {isProcessing && (
              <div className="absolute inset-0 bg-white/60 backdrop-blur-sm flex flex-col items-center justify-center">
                <Loader2 className="animate-spin text-indigo-600 mb-4" size={48} />
                <p className="font-bold text-indigo-600">Gemini is working...</p>
                <p className="text-xs text-indigo-400 mt-1">Applying your edits</p>
              </div>
            )}
          </div>

          {result && (
            <button 
              onClick={() => {
                const link = document.createElement('a');
                link.href = result;
                link.download = 'edited-photo.png';
                link.click();
              }}
              className="w-full py-4 bg-emerald-600 text-white rounded-3xl font-bold hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100 flex items-center justify-center gap-2"
            >
              <Upload className="rotate-180" size={20} />
              Download Result
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
