import React from "react";
import { Activity, HeartPulse, Scale, Footprints, Calendar, Clock, ChevronRight } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { motion } from "motion/react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";

const chartData = [
  { day: "Mon", heartRate: 72, bpSys: 120 },
  { day: "Tue", heartRate: 75, bpSys: 118 },
  { day: "Wed", heartRate: 71, bpSys: 119 },
  { day: "Thu", heartRate: 74, bpSys: 121 },
  { day: "Fri", heartRate: 70, bpSys: 115 },
  { day: "Sat", heartRate: 68, bpSys: 114 },
  { day: "Sun", heartRate: 72, bpSys: 117 },
];

const metrics = [
  { label: "Heart Rate", value: "72 bpm", trend: "-2 bpm", status: "good", icon: HeartPulse, color: "text-rose-500", bg: "bg-rose-50" },
  { label: "Blood Pressure", value: "117/76", trend: "Normal", status: "good", icon: Activity, color: "text-blue-500", bg: "bg-blue-50" },
  { label: "Weight", value: "142 lbs", trend: "-1 lb", status: "neutral", icon: Scale, color: "text-emerald-500", bg: "bg-emerald-50" },
  { label: "Daily Steps", value: "8,432", trend: "+12%", status: "good", icon: Footprints, color: "text-amber-500", bg: "bg-amber-50" },
];

export function Dashboard() {
  return (
    <div className="space-y-6">
      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {metrics.map((metric, idx) => (
          <motion.div 
            key={metric.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
          >
            <Card className="flex flex-col h-full hover:shadow-[0_8px_30px_-10px_rgba(0,0,0,0.1)] transition-shadow">
              <CardContent className="p-5 flex items-start justify-between">
                <div>
                  <p className="text-slate-500 text-sm font-medium mb-1">{metric.label}</p>
                  <h3 className="font-display text-2xl font-bold text-slate-800">{metric.value}</h3>
                  <Badge variant={metric.status === 'good' ? 'success' : 'secondary'} className="mt-2.5 shadow-none rounded-lg px-2 font-semibold">
                    {metric.trend}
                  </Badge>
                </div>
                <div className={`p-3 rounded-2xl ${metric.bg}`}>
                  <metric.icon className={`w-6 h-6 ${metric.color}`} />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-2"
        >
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle>Weekly Vitals</CardTitle>
              <select className="bg-slate-50 border border-slate-200 text-slate-600 text-sm font-semibold rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm">
                <option>Heart Rate</option>
                <option>Blood Pressure</option>
              </select>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorHeart" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', backgroundColor: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(10px)' }}
                />
                <Area type="monotone" dataKey="heartRate" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorHeart)" />
              </AreaChart>
            </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Upcoming Appointments */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="flex flex-col h-full"
        >
          <Card className="flex-1 flex flex-col h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle>Upcoming</CardTitle>
              <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-700">View All</Button>
            </CardHeader>

            <CardContent className="flex-1 flex flex-col space-y-4 pt-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:bg-slate-100/50 transition-colors cursor-pointer group shadow-sm">
              <div className="flex items-start gap-4">
                <img 
                  src="https://images.unsplash.com/photo-1615177393114-bd2917a4f74a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBtYWxlJTIwZG9jdG9yJTIwcG9ydHJhaXQlMjBob3NwaXRhbHxlbnwxfHx8fDE3NzcyNzQ3NDV8MA&ixlib=rb-4.1.0&q=80&w=1080" 
                  alt="Dr. Chen"
                  className="w-12 h-12 rounded-xl object-cover shadow-sm"
                />
                <div className="flex-1">
                  <h4 className="font-display font-bold text-slate-900 text-sm">Dr. Marcus Chen</h4>
                  <p className="text-slate-500 text-xs mt-0.5">Cardiology Follow-up</p>
                  
                  <div className="flex items-center gap-3 mt-3 text-xs font-medium text-slate-600">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-blue-500" />
                      Oct 12
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-blue-500" />
                      10:00 AM
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-500 self-center transition-colors" />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-blue-600 border border-blue-500 shadow-md shadow-blue-200/50 hover:bg-blue-700 transition-colors cursor-pointer text-white">
              <div className="flex flex-col h-full justify-between">
                <div>
                  <h4 className="font-display font-bold text-white text-base">Book a check-up</h4>
                  <p className="text-blue-100 text-sm mt-1 leading-relaxed">It's been 6 months since your last general consultation.</p>
                </div>
                <div className="mt-4 flex items-center gap-2 text-sm font-semibold">
                  Find a Doctor <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
