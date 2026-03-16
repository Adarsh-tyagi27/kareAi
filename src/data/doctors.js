export const DOCTOR_LIST = [
  { name: 'Dr. Rajesh Kumar', speciality: 'Cardiology', almaMater: 'AIIMS New Delhi', hospital: 'Medanta The Medicity', location: 'Gurugram, Haryana', experience: '15+ Years', image: 'https://api.dicebear.com/7.x/notionists/svg?seed=Rajesh' },
  { name: 'Dr. Sneha Reddy', speciality: 'Neurology', almaMater: 'NIMHANS Bangalore', hospital: 'Apollo Hospitals', location: 'Jubilee Hills, Hyderabad', experience: '12+ Years', image: 'https://api.dicebear.com/7.x/notionists/svg?seed=Sneha' },
  { name: 'Dr. Amit Patel', speciality: 'Orthopedics', almaMater: 'KEM Hospital Mumbai', hospital: 'Kokilaben Dhirubhai Ambani Hospital', location: 'Andheri, Mumbai', experience: '20+ Years', image: 'https://api.dicebear.com/7.x/notionists/svg?seed=Amit' },
  { name: 'Dr. Meenakshi Iyer', speciality: 'Dermatology', almaMater: 'CMC Vellore', hospital: 'Fortis Malar Hospital', location: 'Adyar, Chennai', experience: '10+ Years', image: 'https://api.dicebear.com/7.x/notionists/svg?seed=Meenakshi' },
  { name: 'Dr. Vikram Singh', speciality: 'General Medicine', almaMater: 'AFMC Pune', hospital: 'Max Super Speciality Hospital', location: 'Saket, New Delhi', experience: '18+ Years', image: 'https://api.dicebear.com/7.x/notionists/svg?seed=Vikram' },
  { name: 'Dr. Ananya Sharma', speciality: 'Pediatrics', almaMater: 'JIPMER Pondicherry', hospital: 'Manipal Hospital', location: 'Old Airport Road, Bangalore', experience: '14+ Years', image: 'https://api.dicebear.com/7.x/notionists/svg?seed=Ananya' },
  { name: 'Dr. Sanjay Gupta', speciality: 'Gastroenterology', almaMater: 'PGIMER Chandigarh', hospital: 'Artemis Hospital', location: 'Sector 51, Gurugram', experience: '22+ Years', image: 'https://api.dicebear.com/7.x/notionists/svg?seed=Sanjay' },
  { name: 'Dr. Priya Desai', speciality: 'Endocrinology', almaMater: 'Grant Medical College', hospital: 'Breach Candy Hospital', location: 'South Mumbai', experience: '16+ Years', image: 'https://api.dicebear.com/7.x/notionists/svg?seed=Priya' },
  { name: 'Dr. Arvind Menon', speciality: 'Pulmonology', almaMater: 'Stanley Medical College', hospital: 'MGM Healthcare', location: 'Aminjikarai, Chennai', experience: '19+ Years', image: 'https://api.dicebear.com/7.x/notionists/svg?seed=Arvind' },
  { name: 'Dr. Rithika Ghosh', speciality: 'ENT', almaMater: 'Calcutta Medical College', hospital: 'AMRI Hospitals', location: 'Dhakuria, Kolkata', experience: '11+ Years', image: 'https://api.dicebear.com/7.x/notionists/svg?seed=Rithika' },
  { name: 'Dr. Manish Malhotra', speciality: 'Oncology', almaMater: 'Tata Memorial Centre', hospital: 'Rajiv Gandhi Cancer Institute', location: 'Rohini, New Delhi', experience: '25+ Years', image: 'https://api.dicebear.com/7.x/notionists/svg?seed=Manish' },
  { name: 'Dr. Nidhi Agarwal', speciality: 'Psychiatry', almaMater: 'Lady Hardinge Medical College', hospital: 'Vidyasagar Institute', location: 'New Delhi', experience: '13+ Years', image: 'https://api.dicebear.com/7.x/notionists/svg?seed=Nidhi' }
];

export const generateDoctorRecommendations = (recommendedSpecialist, count = 3) => {
  if (!recommendedSpecialist) {
    return [...DOCTOR_LIST].sort(() => 0.5 - Math.random()).slice(0, count);
  }

  const specialMatch = DOCTOR_LIST.filter(doc => 
    doc.speciality.toLowerCase().includes(recommendedSpecialist.toLowerCase()) || 
    recommendedSpecialist.toLowerCase().includes(doc.speciality.toLowerCase())
  );

  // If we don't have enough matching specialists, backfill with General Medicine or random
  let recommendations = [...specialMatch];
  if (recommendations.length < count) {
    const generalMatch = DOCTOR_LIST.filter(doc => doc.speciality === 'General Medicine' && !recommendations.find(r => r.name === doc.name));
    recommendations = [...recommendations, ...generalMatch];
  }
  
  if (recommendations.length < count) {
    const others = DOCTOR_LIST.filter(doc => !recommendations.find(r => r.name === doc.name)).sort(() => 0.5 - Math.random());
    recommendations = [...recommendations, ...others];
  }

  const schedules = ['Mon & Wed', 'Tue & Thu', 'Wed & Fri', 'Mon & Thu', 'Tue & Fri'];
  return recommendations.slice(0, count).map(doc => ({
    ...doc,
    availableDays: schedules[Math.floor(Math.random() * schedules.length)],
    nextAvailableDate: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  }));
};
