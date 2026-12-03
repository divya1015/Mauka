export const CATEGORIES = [
  {
    id: 'talent_creative',
    label: 'Talent & Creative',
    subcategories: [
      'singing',
      'dancing',
      'acting',
      'auditions',
      'modelling',
      'open_mic',
      'photography',
      'art',
      'writing',
      'poetry',
      'content_creation',
    ],
  },
  {
    id: 'competitions',
    label: 'Competitions',
    subcategories: [
      'debate',
      'public_speaking',
      'quiz',
      'coding',
      'hackathons',
      'business_plan',
      'science',
      'sports',
      'inter_college',
    ],
  },
  {
    id: 'jobs',
    label: 'Jobs',
    subcategories: ['fresher', 'experienced', 'full_time', 'part_time', 'remote', 'local'],
  },
  {
    id: 'internships_training',
    label: 'Internships & Training',
    subcategories: ['paid_internship', 'unpaid_internship', 'apprenticeship', 'live_project', 'training'],
  },
  {
    id: 'events_experiences',
    label: 'Events & Experiences',
    subcategories: ['college_fest', 'youth_festival', 'networking', 'startup_event', 'workshop', 'seminar'],
  },
  {
    id: 'scholarships_programmes',
    label: 'Scholarships & Programmes',
    subcategories: ['scholarship', 'fellowship', 'government_scheme', 'volunteering', 'youth_exchange'],
  },
];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id);

export const SUPPORTED_LOCATIONS = [
  { city: 'Jaipur', state: 'Rajasthan', country: 'India', isDefault: true, active: true },
  { city: 'Jodhpur', state: 'Rajasthan', country: 'India', isDefault: false, active: false },
  { city: 'Udaipur', state: 'Rajasthan', country: 'India', isDefault: false, active: false },
  { city: 'Kota', state: 'Rajasthan', country: 'India', isDefault: false, active: false },
  { city: 'Delhi NCR', state: 'Delhi', country: 'India', isDefault: false, active: false },
  { city: 'Bengaluru', state: 'Karnataka', country: 'India', isDefault: false, active: false },
  { city: 'Mumbai', state: 'Maharashtra', country: 'India', isDefault: false, active: false },
];

export const INDIA_STATES_AND_CITIES = [
  {
    state: 'Rajasthan',
    cities: [
      'Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer', 'Bikaner', 'Alwar', 'Sikar',
      'Bhilwara', 'Pali', 'Sri Ganganagar', 'Bharatpur', 'Jaisalmer', 'Barmer',
      'Jhunjhunu', 'Chittorgarh', 'Bundi', 'Tonk', 'Sawai Madhopur', 'Nagaur',
    ],
  },
  { state: 'Delhi', cities: ['New Delhi', 'Delhi NCR'] },
  { state: 'Maharashtra', cities: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Aurangabad', 'Thane'] },
  { state: 'Karnataka', cities: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi'] },
  { state: 'Uttar Pradesh', cities: ['Lucknow', 'Noida', 'Kanpur', 'Varanasi', 'Agra', 'Prayagraj', 'Ghaziabad'] },
  { state: 'Gujarat', cities: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar'] },
  { state: 'Telangana', cities: ['Hyderabad', 'Warangal'] },
  { state: 'Tamil Nadu', cities: ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli'] },
  { state: 'West Bengal', cities: ['Kolkata', 'Howrah', 'Siliguri', 'Durgapur'] },
  { state: 'Madhya Pradesh', cities: ['Indore', 'Bhopal', 'Gwalior', 'Jabalpur', 'Ujjain'] },
  { state: 'Haryana', cities: ['Gurugram', 'Faridabad', 'Chandigarh', 'Panipat', 'Rohtak'] },
  { state: 'Punjab', cities: ['Chandigarh', 'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala'] },
  { state: 'Bihar', cities: ['Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur'] },
  { state: 'Odisha', cities: ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Puri'] },
  { state: 'Kerala', cities: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur'] },
  { state: 'Andhra Pradesh', cities: ['Visakhapatnam', 'Vijayawada', 'Tirupati', 'Guntur'] },
  { state: 'Assam', cities: ['Guwahati', 'Dibrugarh', 'Silchar'] },
  { state: 'Jharkhand', cities: ['Ranchi', 'Jamshedpur', 'Dhanbad'] },
  { state: 'Chhattisgarh', cities: ['Raipur', 'Bhilai', 'Bilaspur'] },
  { state: 'Uttarakhand', cities: ['Dehradun', 'Haridwar', 'Rishikesh', 'Haldwani'] },
  { state: 'Himachal Pradesh', cities: ['Shimla', 'Dharamshala', 'Mandi'] },
  { state: 'Jammu & Kashmir', cities: ['Srinagar', 'Jammu'] },
  { state: 'Goa', cities: ['Panaji', 'Margao'] },
  { state: 'Tripura', cities: ['Agartala'] },
  { state: 'Manipur', cities: ['Imphal'] },
  { state: 'Meghalaya', cities: ['Shillong'] },
  { state: 'Nagaland', cities: ['Kohima', 'Dimapur'] },
  { state: 'Arunachal Pradesh', cities: ['Itanagar'] },
  { state: 'Mizoram', cities: ['Aizawl'] },
  { state: 'Sikkim', cities: ['Gangtok'] },
  { state: 'Puducherry', cities: ['Puducherry'] },
  { state: 'Ladakh', cities: ['Leh'] },
  { state: 'Andaman & Nicobar Islands', cities: ['Port Blair'] },
  { state: 'Dadra & Nagar Haveli and Daman & Diu', cities: ['Daman', 'Silvassa'] },
  { state: 'Lakshadweep', cities: ['Kavaratti'] },
];

export const VERIFICATION_STATUSES = ['pending', 'approved', 'rejected', 'needs_recheck'];
export const LISTING_STATUSES = ['draft', 'active', 'expired', 'cancelled', 'closed', 'rejected'];
export const OPPORTUNITY_MODES = ['online', 'offline', 'hybrid', 'not_specified'];
export const USER_ROLES = ['user', 'admin'];
export const PRIMARY_GOALS = ['talent', 'jobs', 'student', 'everything'];
