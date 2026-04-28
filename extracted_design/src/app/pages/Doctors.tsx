import React from "react";
import { Search, MapPin, Star, Calendar, Clock, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import { Input } from "../components/ui/input";
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";

const doctors = [
  {
    id: 1,
    name: "Dr. Marcus Chen",
    specialty: "Cardiology",
    rating: 4.9,
    reviews: 124,
    location: "Downtown Clinic",
    availability: "Next available: Tomorrow",
    image: "https://images.unsplash.com/photo-1615177393114-bd2917a4f74a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBtYWxlJTIwZG9jdG9yJTIwcG9ydHJhaXQlMjBob3NwaXRhbHxlbnwxfHx8fDE3NzcyNzQ3NDV8MA&ixlib=rb-4.1.0&q=80&w=1080",
    tags: ["Hypertension", "Heart Failure"],
  },
  {
    id: 2,
    name: "Dr. Elena Rodriguez",
    specialty: "Primary Care",
    rating: 4.8,
    reviews: 89,
    location: "Westside Health",
    availability: "Next available: Today, 3:00 PM",
    image: "https://images.unsplash.com/photo-1673865641073-4479f93a7776?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBmZW1hbGUlMjBkb2N0b3IlMjBwb3J0cmFpdCUyMGhvc3BpdGFsfGVufDF8fHx8MTc3NzI3NDc0NXww&ixlib=rb-4.1.0&q=80&w=1080",
    tags: ["Preventive Care", "Women's Health"],
  },
  {
    id: 3,
    name: "Dr. James Wilson",
    specialty: "Neurology",
    rating: 4.9,
    reviews: 215,
    location: "Medical Center",
    availability: "Next available: Oct 15",
    image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
    tags: ["Migraines", "Sleep Disorders"],
  },
  {
    id: 4,
    name: "Dr. Sarah Patel",
    specialty: "Dermatology",
    rating: 4.7,
    reviews: 156,
    location: "North Hills Clinic",
    availability: "Next available: Oct 18",
    image: "https://images.unsplash.com/photo-1594824436998-058d015b3c5a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
    tags: ["Acne", "Skin Cancer Screening"],
  }
];

export function Doctors() {
  const [searchQuery, setSearchQuery] = React.useState("");

  const filteredDoctors = doctors.filter(doc => 
    doc.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    doc.specialty.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Find a Specialist</h1>
          <p className="text-slate-500 mt-2">Book an appointment with our network of top healthcare professionals.</p>
        </div>
        
        <div className="relative max-w-md w-full md:w-auto">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 z-10" />
          <Input 
            type="text" 
            placeholder="Search doctors, specialties, or conditions..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 py-6 text-base"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredDoctors.map((doc, idx) => (
          <motion.div
            key={doc.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.1 }}
            className="h-full"
          >
            <Card className="group h-full flex flex-col hover:shadow-xl hover:shadow-blue-900/5 transition-all duration-300">
              <CardContent className="p-5 flex flex-col h-full">
                <div className="flex gap-4 items-start">
                  <div className="relative">
                    <img src={doc.image} alt={doc.name} className="w-20 h-20 rounded-2xl object-cover shadow-sm" />
                    <div className="absolute -bottom-2 -right-2 bg-white rounded-lg px-2 py-0.5 shadow-sm border border-slate-100 flex items-center gap-1 text-xs font-bold text-slate-700">
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                      {doc.rating}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-display font-bold text-lg text-slate-900 truncate">{doc.name}</h3>
                    <p className="text-blue-600 font-semibold text-sm">{doc.specialty}</p>
                    <div className="flex items-center gap-1 mt-2 text-slate-500 text-xs font-medium">
                      <MapPin className="w-3.5 h-3.5" />
                      <span className="truncate">{doc.location}</span>
                    </div>
                    <div className="flex items-center gap-1 mt-1 text-slate-500 text-xs font-medium">
                      <Calendar className="w-3.5 h-3.5" />
                      <span className="truncate text-emerald-600">{doc.availability}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {doc.tags.map(tag => (
                    <Badge key={tag} variant="secondary" className="font-medium text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>

                <div className="mt-auto pt-6">
                  <Button variant="default" className="w-full bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white rounded-2xl py-6 font-semibold flex items-center justify-center gap-2 group-hover:shadow-md shadow-blue-200/50 shadow-none border-0">
                    Book Appointment
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
