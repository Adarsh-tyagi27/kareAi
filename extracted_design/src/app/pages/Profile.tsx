import React from "react";
import { User, Phone, Mail, MapPin, Shield, Activity, FileText, Download, Calendar, Pill } from "lucide-react";
import { motion } from "motion/react";

export function Profile() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-6">
        {/* Profile Sidebar */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="w-full md:w-1/3 xl:w-1/4"
        >
          <div className="p-6 rounded-3xl bg-white/80 backdrop-blur-xl border border-white shadow-[0_4px_24px_-10px_rgba(0,0,0,0.05)] text-center flex flex-col items-center">
            <div className="relative mb-4">
              <img 
                src="https://images.unsplash.com/photo-1762522921456-cdfe882d36c3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx5b3VuZyUyMHByb2Zlc3Npb25hbCUyMHdvbWFuJTIwcG9ydHJhaXQlMjBzbWlsaW5nfGVufDF8fHx8MTc3NzMxMzY2NXww&ixlib=rb-4.1.0&q=80&w=1080" 
                alt="Sarah Jenkins"
                className="w-32 h-32 rounded-full object-cover border-4 border-white shadow-lg"
              />
              <span className="absolute bottom-2 right-2 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full"></span>
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Sarah Jenkins</h2>
            <p className="text-blue-600 font-medium text-sm mt-1">Patient ID: #9042-8812</p>

            <div className="w-full h-px bg-slate-100 my-6"></div>

            <div className="w-full space-y-4 text-left">
              <div className="flex items-center gap-3 text-slate-600">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-sm font-medium">(555) 123-4567</span>
              </div>
              <div className="flex items-center gap-3 text-slate-600">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-sm font-medium truncate">sarah.j@example.com</span>
              </div>
              <div className="flex items-center gap-3 text-slate-600">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-sm font-medium">124 Maple St, Seattle WA</span>
              </div>
              <div className="flex items-center gap-3 text-slate-600">
                <Shield className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-sm font-medium">BlueCross PPO</span>
              </div>
            </div>

            <button className="w-full mt-8 py-3 bg-slate-50 text-slate-700 hover:bg-slate-100 rounded-2xl font-semibold border border-slate-200 transition-colors">
              Edit Profile
            </button>
          </div>
        </motion.div>

        {/* Main Content */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex-1 space-y-6"
        >
          {/* Medical History & Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-3xl bg-blue-600 border border-blue-500 shadow-md shadow-blue-200/50 text-white flex items-start justify-between">
              <div>
                <p className="text-blue-100 text-sm font-medium">Blood Type</p>
                <h3 className="font-display text-2xl font-bold mt-1">O Positive</h3>
              </div>
              <Activity className="w-6 h-6 text-blue-200" />
            </div>
            
            <div className="p-5 rounded-3xl bg-white/80 backdrop-blur-xl border border-white shadow-[0_4px_24px_-10px_rgba(0,0,0,0.05)] flex items-start justify-between">
              <div>
                <p className="text-slate-500 text-sm font-medium">Height</p>
                <h3 className="font-display text-2xl font-bold text-slate-800 mt-1">5'6"</h3>
              </div>
              <User className="w-6 h-6 text-slate-300" />
            </div>

            <div className="p-5 rounded-3xl bg-white/80 backdrop-blur-xl border border-white shadow-[0_4px_24px_-10px_rgba(0,0,0,0.05)] flex items-start justify-between">
              <div>
                <p className="text-slate-500 text-sm font-medium">Weight</p>
                <h3 className="font-display text-2xl font-bold text-slate-800 mt-1">142 lbs</h3>
              </div>
              <Activity className="w-6 h-6 text-slate-300" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Medications */}
            <div className="p-6 rounded-3xl bg-white/80 backdrop-blur-xl border border-white shadow-[0_4px_24px_-10px_rgba(0,0,0,0.05)]">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-display text-xl font-bold text-slate-900">Active Medications</h3>
                <button className="text-blue-600 text-sm font-semibold hover:text-blue-700 transition-colors">Request Refill</button>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="p-2.5 bg-blue-100 text-blue-600 rounded-xl">
                    <Pill className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-slate-800">Lisinopril</h4>
                    <p className="text-slate-500 text-sm font-medium mt-0.5">10mg • Once daily</p>
                    <p className="text-xs text-slate-400 mt-2">Refills remaining: 2</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="p-2.5 bg-amber-100 text-amber-600 rounded-xl">
                    <Pill className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-slate-800">Vitamin D3</h4>
                    <p className="text-slate-500 text-sm font-medium mt-0.5">2000 IU • With food</p>
                    <p className="text-xs text-slate-400 mt-2">Refills remaining: 0</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Documents */}
            <div className="p-6 rounded-3xl bg-white/80 backdrop-blur-xl border border-white shadow-[0_4px_24px_-10px_rgba(0,0,0,0.05)]">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-display text-xl font-bold text-slate-900">Documents & Reports</h3>
                <button className="text-blue-600 text-sm font-semibold hover:text-blue-700 transition-colors">View All</button>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100 group cursor-pointer">
                  <div className="flex items-center gap-4">
                    <div className="p-2.5 bg-rose-50 text-rose-500 rounded-xl group-hover:bg-rose-100 transition-colors">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">Comprehensive Blood Panel</h4>
                      <p className="text-slate-500 text-xs font-medium mt-0.5">Sep 24, 2025</p>
                    </div>
                  </div>
                  <Download className="w-5 h-5 text-slate-400 group-hover:text-blue-500 transition-colors" />
                </div>
                
                <div className="flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100 group cursor-pointer">
                  <div className="flex items-center gap-4">
                    <div className="p-2.5 bg-blue-50 text-blue-500 rounded-xl group-hover:bg-blue-100 transition-colors">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">Cardiology Consultation Notes</h4>
                      <p className="text-slate-500 text-xs font-medium mt-0.5">Aug 12, 2025</p>
                    </div>
                  </div>
                  <Download className="w-5 h-5 text-slate-400 group-hover:text-blue-500 transition-colors" />
                </div>
                
                <div className="flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100 group cursor-pointer">
                  <div className="flex items-center gap-4">
                    <div className="p-2.5 bg-emerald-50 text-emerald-500 rounded-xl group-hover:bg-emerald-100 transition-colors">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">Annual Physical Summary</h4>
                      <p className="text-slate-500 text-xs font-medium mt-0.5">Jan 05, 2025</p>
                    </div>
                  </div>
                  <Download className="w-5 h-5 text-slate-400 group-hover:text-blue-500 transition-colors" />
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
