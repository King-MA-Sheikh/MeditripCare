// Doctor data array with ID mapping
// const allDoctors = [
//     // Page 1 Doctors (IDs 1-20)
//     {
//         id: 1,
//         name: "Dr. Ashok Seth",
//         title: "CHAIRMAN CARDIAC SCIENCE,<br>Fortis Okhla",
//         description: "Dr. Ashok Seth: Accomplished Cardiologist and Educator",
//         hospital: "",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-ashok-seth.png",
//         page: "Page1",
//         slug: "dr-ashok-seth"
//     },
//     {
//         id: 2,
//         name: "Dr. Anish Gupta CK Birla",
//         title: "Specialist",
//         description: "Dr. Anish Gupta CK Birla – Expert ENT Specialist and Surgeon",
//         hospital: "🏥 CK Birla Hospital",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-anish-gupta-ck-birla.png",
//         page: "Page1",
//         slug: "dr-anish-gupta-ck-birla"
//     },
//     {
//         id: 3,
//         name: "Dr. Giriraj Bora Artemis hospital",
//         title: "Specialist",
//         description: "Dr. Giriraj Bora: A Leading Expert in Liver Transplant and GI",
//         hospital: "🏥 Artemis Hospital",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-giriraj-bora-artemis-hospital.png",
//         page: "Page1",
//         slug: "dr-giriraj-bora-artemis-hospital"
//     },
//     {
//         id: 4,
//         name: "Dr. Gaurav Dixit artemis",
//         title: "Unit Head - Haemato Oncology",
//         description: "BMT, Haematopoietic Stem Cell Transplant, Hematology",
//         hospital: "",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-gaurav-dixit-artemis.png",
//         page: "Page1",
//         slug: "dr-gaurav-dixit-artemis"
//     },
//     {
//         id: 5,
//         name: "Dr. Dharma Chaudhary BMT Sanar Hospital",
//         title: "Specialist",
//         description: "Post-graduation in Internal Medicine Doctorate in Clinical Hematology from AIIMS All India...",
//         hospital: "⌚1800.0 years",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-dharma-chaudhary-bmt-sanar-hospital.png",
//         page: "Page1",
//         slug: "dr-dharma-chaudhary-bmt-sanar-hospital"
//     },
//     {
//         id: 6,
//         name: "Dr. Deepak Sarin medanta",
//         title: "Specialist",
//         description: "Dr. Deepak Sarin - Vice Chairman and Head & Neck Onco Surgery...",
//         hospital: "specialist",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-deepak-sarin-medanta.png",
//         page: "Page1",
//         slug: "dr-deepak-sarin-medanta"
//     },
//     {
//         id: 7,
//         name: "Dr. Biswajyoti Hazarika artemis",
//         title: "Specialist",
//         description: "Chief - Head & Neck Surgery",
//         hospital: "🏥 Artemis Hospital",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-biswajyoti-hazarika-artemis.png",
//         page: "Page1",
//         slug: "dr-biswajyoti-hazarika-artemis"
//     },
//     {
//         id: 8,
//         name: "Dr. Bhaba Nanda Das",
//         title: "Specialist",
//         description: "Dr. Bhaba Nanda Das is a trusted medical professional focused on patient-first...",
//         hospital: "",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-bhaba-nanda-das.png",
//         page: "Page1",
//         slug: "dr-bhaba-nanda-das"
//     },
//     {
//         id: 9,
//         name: "Dr. Balbir Singh",
//         title: "Chairman - Cardiac Sciences<br>32.0 Years",
//         description: "Dr. Balbir Singh: A Profile in Cardiac Excellence Overview:",
//         hospital: "",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-balbir-singh.png",
//         page: "Page1",
//         slug: "dr-balbir-singh"
//     },
//     {
//         id: 10,
//         name: "Dr. Avnish Seth VSM manipal hospital",
//         title: "Specialist",
//         description: "Dwarka – Delhi Dr. Avnish Seth VSM Head - Medical Gastroenterology Hepatology...",
//         hospital: "🏥 manipal hospital",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-avnish-seth-vsm-manipal-hospital.png",
//         page: "Page1",
//         slug: "dr-avnish-seth-vsm-manipal-hospital"
//     },
//     {
//         id: 11,
//         name: "Dr. Asoke Vaid medanta",
//         title: "Chairman of Medical and Haemato Oncology at Cancer Institute, Gurugram",
//         description: "Dr. Asoke Vaid: A Profile Full Name: Dr. Ashok Kumar Vaid",
//         hospital: "🏥 Medanta",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-asoke-vaid-medanta.png",
//         page: "Page1",
//         slug: "dr-asoke-vaid-medanta"
//     },
//     {
//         id: 12,
//         name: "Dr. Arvinder Singh Soin",
//         title: "Chairman, Institute of Liver Transplantation and Regenerative Medicine",
//         description: "Dr. Arvinder Singh Soin - Leading Liver Transplant Expert Location: Gurugram, South...",
//         hospital: "",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-arvinder-singh-soin.png",
//         page: "Page1",
//         slug: "dr-arvinder-singh-soin"
//     },
//     {
//         id: 13,
//         name: "Dr. Aru Chhabra Handa medanta",
//         title: "Specialist",
//         description: "Dr. Aru Chhabra Handa: Director of ENT and Head & Neck Surgery...",
//         hospital: "Fortis Okhla",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-aru-chhabra-handa-medanta.png",
//         page: "Page1",
//         slug: "dr-aru-chhabra-handa-medanta"
//     },
//     {
//         id: 14,
//         name: "Dr. Anoop K Ganjoo apollo",
//         title: "Specialist",
//         description: "Dr. Anoop K Ganjoo Highly experienced cardiothoracic surgeon with 44 years in...",
//         hospital: "🏥 CK Birla Hospital",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-anoop-k-ganjoo-apollo.png",
//         page: "Page1",
//         slug: "dr-anoop-k-ganjoo-apollo"
//     },
//     {
//         id: 15,
//         name: "Dr. Anish Gupta CK Birla Hospital",
//         title: "Specialist",
//         description: "Dr. Anish Gupta CK Birla - Expert ENT Specialist and Surgeon Dr....",
//         hospital: "🏥 CK Birla Hospital",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-anish-gupta-ck-birla-hospital.png",
//         page: "Page1",
//         slug: "dr-anish-gupta-ck-birla-hospital"
//     },
//     {
//         id: 16,
//         name: "Dr. Anil Bhan medanta",
//         title: "Specialist",
//         description: "Dr. Anil Bhan: A Renowned Cardiac Surgeon Innovative Pioneer: Dr. Anil Bhan...",
//         hospital: "",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-anil-bhan-medanta.png",
//         page: "Page1",
//         slug: "dr-anil-bhan-medanta"
//     },
//     {
//         id: 17,
//         name: "Dr. Anand Jaiswal Medanta",
//         title: "Medanta<br>30.0 years",
//         description: "Dr. Anand Jaiswal: A Renowned Expert in Respiratory Medicine Senior Director Respiratory...",
//         hospital: "",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-anand-jaiswal-medanta.png",
//         page: "Page1",
//         slug: "dr-anand-jaiswal-medanta"
//     },
//     {
//         id: 18,
//         name: "Dr. Amanjeet Singh medanta",
//         title: "Director & Head of Colorectal Surgery at Medanta Hospital, Gurugram, South Delhi.",
//         description: "Dr. Amanjeet Singh: Pioneer in Colorectal Surgery",
//         hospital: "🏥 Medanta Hospital",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-amanjeet-singh-medanta.png",
//         page: "Page1",
//         slug: "dr-amanjeet-singh-medanta"
//     },
//     {
//         id: 19,
//         name: "Anuj Shukla",
//         title: "Cardiologist",
//         description: "Test",
//         hospital: "🏥Tata Memorial Hospital",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/upload_6950e6a2a4ff47.35197276.jpg",
//         page: "Page1",
//         slug: "anuj-shukla"
//     },
//     {
//         id: 20,
//         name: "Dr. Ankur Bahl",
//         title: "Senior Director Medical Oncology at Fortis Gurgaon",
//         description: "Name: Dr. Ankur Bahl Position: Senior Director Medical Oncology at Fortis Gurgaon...",
//         hospital: "",
//         image: "https://i.imgur.com/r6QJ7Wz.png",
//         page: "Page1",
//         slug: "dr-ankur-bahl"
//     },

//     // Page 2 Doctors (IDs 21-40)
//     {
//         id: 21,
//         name: "Dr. Tarun Grover",
//         title: "Director Peripheral Vascular and Endovascular Sciences",
//         description: "Dr. Tarun Grover is a distinguished name in Vascular and Endovascular Sciences...",
//         hospital: "",
//         image: "",
//         page: "Page2",
//         slug: "dr-tarun-grover"
//     },
//     {
//         id: 22,
//         name: "Dr. Surinder Singh Khatana",
//         title: "Senior Consultant in Cardio Thoracic and Vascular Surgery",
//         description: "• Educational Background: • Completed MBBS from Maulana Azad Medical College (MAMC),...",
//         hospital: "🏥 Fortis Memorial Research Institute",
//         image: "",
//         page: "Page2",
//         slug: "dr-surinder-singh-khatana"
//     },
//     {
//         id: 23,
//         name: "Dr. Krishan Chugh",
//         title: "Principal Director of Pediatrics at Fortis Gurgaon",
//         description: "Dr. Krishan Chugh: A Leading Pediatrician Principal Director of Pediatrics at Fortis...",
//         hospital: "🏥 Fortis Memorial Research Institute",
//         image: "",
//         page: "Page2",
//         slug: "dr-krishan-chugh"
//     },
//     {
//         id: 24,
//         name: "Dr. Mohamed Rela",
//         title: "Director, Dr. Rela Institute and Medical Centre, Chennai",
//         description: "Prof. Dr. Mohamed Rela: Renowned Liver Transplant Surgeon Credentials: MBBS, MS, FRCS...",
//         hospital: "",
//         image: "",
//         page: "Page2",
//         slug: "dr-mohamed-rela"
//     },
//     {
//         id: 25,
//         name: "Dr. B.C. Roy",
//         title: "Professor of Liver Transplantation by The Institute of Postgraduate Education and Medical Research, Kolkata.",
//         description: "Prof (Dr.) Subhash Gupta: A Pioneer in Liver Transplant and Biliary Sciences...",
//         hospital: "Max Super Speciality Hospital",
//         image: "",
//         page: "Page2",
//         slug: "dr-bc-roy"
//     },
//     {
//         id: 26,
//         name: "Dr. Z.S. Meharwal fortis scort",
//         title: "Title: Executive Director Cardio Thoracic Vascular Surgery",
//         description: "Name: Dr. Z.S. Meharwal Title: Executive Director Cardio Thoracic Vascular Surgery Hospital:....",
//         hospital: "Fortis Escorts Heart Institute",
//         image: "",
//         page: "Page2",
//         slug: "dr-zs-meharwal-fortis-scort"
//     },
//     {
//         id: 27,
//         name: "Dr. Vivek Vij",
//         title: "Organ Transplant | Liver Transplant",
//         description: "Dr. Vivek Vij fmri Affiliation: Fortis Memorial Research Institute Specialization: Organ Transplant...",
//         hospital: "🏥 Fortis Memorial Research Institute",
//         image: "",
//         page: "Page2",
//         slug: "dr-vivek-vij"
//     },
//     {
//         id: 28,
//         name: "Dr. Vinod Raina",
//         title: "Former Professor and Head of Medical Oncology at All India Institute of Medical Sciences (AIIMS), New Delhi.",
//         description: "Dr. Vinod Raina: A Distinguished Career in Medical Oncology Renowned Medical Oncologist...",
//         hospital: "",
//         image: "",
//         page: "Page2",
//         slug: "dr-vinod-raina"
//     },
//     {
//         id: 29,
//         name: "Dr. Vineet Kaul",
//         title: "Dr. Vineet Kaul: A Profile in Head and Neck Surgical Oncology<br>32.0 Years",
//         description: "Dr. Vineet Kaul: A Profile in Head and Neck Surgical Oncology Education...",
//         hospital: "",
//         image: "",
//         page: "Page2",
//         slug: "dr-vineet-kaul"
//     },
//     {
//         id: 30,
//         name: "Dr. Vinayak Agrawal",
//         title: "Title: Director Non-Invasive Cardiology at Fortis Gurgaon",
//         description: "Title: Director Non-Invasive Cardiology at Fortis Gurgaon Name: Dr. Vinayak Agrawal Experience:...",
//         hospital: "🏥Fortis Memorial Research Institute",
//         image: "",
//         page: "Page2",
//         slug: "dr-vinayak-agrawal"
//     },
//     {
//         id: 31,
//         name: "Dr. Vikram Sharma",
//         title: "Title: Director of Urology & Head of Robotic Urology",
//         description: "Name: Dr. Vikram Sharma Title: Director of Urology & Head of Robotic...",
//         hospital: "🏥 Fortis Memorial Research Institute",
//         image: "",
//         page: "Page2",
//         slug: "dr-vikram-sharma"
//     },
//     {
//         id: 32,
//         name: "Dr. Vikas Dua Fortis memorial",
//         title: "Additional Director & HOD Pediatric Hemato-Oncologist and Bone Marrow Transplant",
//         description: "Dr. Vikas Dua - FMRI Additional Director & HOD Pediatric Hemato-Oncologist and...",
//         hospital: "",
//         image: "",
//         page: "Page2",
//         slug: "dr-vikas-dua-fortis-memorial"
//     },
//     {
//         id: 33,
//         name: "Dr. Vedant Kabra",
//         title: "Principal Director of Surgical Oncology<br>Fortis Memorial Research Institute",
//         description: "Dr. Vedant Kabra: Principal Director of Surgical Oncology Fortis Memorial Research Institute,.....",
//         hospital: "",
//         image: "",
//         page: "Page2",
//         slug: "dr-vedant-kabra"
//     },
//     {
//         id: 34,
//         name: "Dr. V. P. Singh",
//         title: "Distinguished Chairman of the Institute of Neuroscience, an exemplary figure in the field.",
//         description: "Dr. V. P. Singh: Pioneering Neurosurgeon and Innovator Medanta Hospital Introduction Dr......",
//         hospital: "🏥 Medanta - The Medicity",
//         image: "",
//         page: "Page2",
//         slug: "dr-vp-singh"
//     },
//     {
//         id: 35,
//         name: "Dr. Tapan Singh Chauhan",
//         title: "Senior Consultant in Surgical Oncology, Robotics, GI & HPB, Gynae & Peritoneal Surface Oncology",
//         description: "Name: Dr. Tapan Singh Chauhan Designation: Senior Consultant in Surgical Oncology, Robotics,.....",
//         hospital: "🏥 Artemis Hospital",
//         image: "",
//         page: "Page2",
//         slug: "dr-tapan-singh-chauhan"
//     },
//     {
//         id: 36,
//         name: "Dr. Tanya Buckshee Rohatgi max saket",
//         title: "Associate Director<br>Infertility & IVF",
//         description: "Dr. Tanya Buckshee Rohatgi: A Profile Introduction: Name: Dr. Tanya Buckshee Rohatgi....",
//         hospital: "",
//         image: "",
//         page: "Page2",
//         slug: "dr-tanya-buckshee-rohatgi-max-saket"
//     },
//     {
//         id: 37,
//         name: "Dr. Sunny Garg",
//         title: "Dr. Sunny Garg is the Head of Department and a Senior Consultant in the Department of Medical Oncology, renowned for his extensive expertise.<br>30.0 years",
//         description: "Dr. Sunny Garg is the Head of Department and a Senior Consultant.....",
//         hospital: "",
//         image: "",
//         page: "Page2",
//         slug: "dr-sunny-garg"
//     },
//     {
//         id: 38,
//         name: "Dr. Suhail Naseem Bukhari",
//         title: "Senior Director - Vascular & Endo Vascular Surgery.",
//         description: "Dr. Suhail Naseem Bukhari Name: Dr. Suhail Naseem Bukhari Position: Senior Director...",
//         hospital: "🏥 BLK-Max Super Speciality Hospital",
//         image: "",
//         page: "Page2",
//         slug: "dr-suhail-naseem-bukhari"
//     },
//     {
//         id: 39,
//         name: "Dr. Suhail Durrani",
//         title: "He works as a Consultant and has extensive experience in treating various Endocrine disorders, especially Diabetes.",
//         description: "DR. DUHAIL DURRANI APOLLO HOSPITAL Dr. Suhail Durani is a dedicated and...",
//         hospital: "🏥Max Super Speciality Hospital",
//         image: "",
//         page: "Page2",
//         slug: "dr-suhail-durrani"
//     },
//     {
//         id: 40,
//         name: "Dr. Sudhir Dubay",
//         title: "Chairman - Endoscopic Portal Minimal Invasive Neurosurgery<br>Endoscopic Portal Minimal Invasive",
//         description: "Medanta - The Medicity<br>Name: Dr. Sudhir Dubay Position: Chairman - Endoscopic Portal Minimal Invasive Neurosurgery.....",
//         hospital: "",
//         image: "",
//         page: "Page2",
//         slug: "dr-sudhir-dubay"
//     },

//     // Page 3 Doctors (IDs 41-60)
//     {
//         id: 41,
//         name: "Dr. Sudheer Kumar Tyagi",
//         title: "Specialist<br>Specialist",
//         description: "Dr. Sudheer Kumar Tyagi - Neurosurgeon Profile Medical Credentials: MBBS University of...",
//         hospital: "",
//         image: "",
//         page: "Page3",
//         slug: "dr-sudheer-kumar-tyagi"
//     },
//     {
//         id: 42,
//         name: "Dr. Subhash Chandra",
//         title: "Chairman & HOD, Cardiology Dept., BLK-Max Super Speciality Hospital",
//         description: "1 Dr. Subhash Chandra: Interventional Cardiologist Profile: Chairman & HOD, Cardiology Dept.,...",
//         hospital: "🏥 BLK-Max Super Speciality Hospital",
//         image: "",
//         page: "Page3",
//         slug: "dr-subhash-chandra"
//     },
//     {
//         id: 43,
//         name: "Dr. Shafiq Ahmed",
//         title: "Director - Urology, Andrology & Renal Transplant",
//         description: "Dr. Shafiq Ahmed Position: Director - Urology, Andrology & Renal Transplant Centre...",
//         hospital: "🏥 BLK-Max Super Speciality Hospital",
//         image: "",
//         page: "Page3",
//         slug: "dr-shafiq-ahmed"
//     },
//     {
//         id: 44,
//         name: "Dr. Sanjay Sarup",
//         title: "Head – Orthopedics (Unit-II)",
//         description: "Dr. Sanjay Sarup: Leading Expert in Pediatric Orthopedics and Spine Surgery Designation:...",
//         hospital: "",
//         image: "",
//         page: "Page3",
//         slug: "dr-sanjay-sarup"
//     },
//     {
//         id: 45,
//         name: "Dr. Sandeep Guleria",
//         title: "Professor in the Department of Surgery at AIIMS, New Delhi.",
//         description: "Dr. Sandeep Guleria: Transplant Surgeon Specialization: Kidney Transplant Experience: 33 years Location:...",
//         hospital: "Apollo Hospital",
//         image: "",
//         page: "Page3",
//         slug: "dr-sandeep-guleria"
//     },
//     {
//         id: 46,
//         name: "Dr. S.K.S. Marya",
//         title: "Chairman & Chief Surgeon - Orthopaedics & Joint Replacement at Max Smart Hospital, Saket & Max Hospital, Gurgaon",
//         description: "Dr. S.K.S. Marya: Accomplished Orthopedic Surgeon and Joint Replacement Specialist Experience: Over...",
//         hospital: "Max Super Speciality Hospital",
//         image: "",
//         page: "Page3",
//         slug: "dr-sks-marya"
//     },
//     {
//         id: 47,
//         name: "Dr. S.K.S. Marya max saket",
//         title: "Title: Chairman & Chief Surgeon",
//         description: "Dr. S.K.S. Marya: A Renowned Orthopedic Surgeon Overview: Full Name: Dr. S.K.S....",
//         hospital: "🏥 Max Super Speciality Hospital",
//         image: "",
//         page: "Page3",
//         slug: "dr-sks-marya-max-saket"
//     },
//     {
//         id: 48,
//         name: "Dr. S M Shuaib Zaidi",
//         title: "Doctor, Surgical Oncology",
//         description: "Dr. S M Shuaib Zaidi Apollo: Leading Surgical Oncologist Name: Dr. S...",
//         hospital: "",
//         image: "",
//         page: "Page3",
//         slug: "dr-sm-shuaib-zaidi"
//     },
//     {
//         id: 49,
//         name: "Dr. Rukayya Mir apollo sarita",
//         title: "Consultant Surgical Oncologist",
//         description: "Name: Dr. Rukayya Mir Title: Consultant Surgical Oncologist Hospital: Indraprastha Apollo...",
//         hospital: "Apollo Hospital",
//         image: "",
//         page: "Page3",
//         slug: "dr-rukayya-mir-apollo-sarita"
//     },
//     {
//         id: 50,
//         name: "Dr. Rohit Bansil",
//         title: "Associate Director - Neuro Surgery & Neuro Spine",
//         description: "Dr. Rohit Bansil Position: Associate Director - Neuro Surgery & Neuro Spine...",
//         hospital: "BLK-Max Super Speciality Hospital",
//         image: "",
//         page: "Page3",
//         slug: "dr-rohit-bansil"
//     },
//     {
//         id: 51,
//         name: "Dr. Ramji Mehrotra",
//         title: "Vice Chairman & Chief, Cardiothoracic & Vascular Surgery",
//         description: "Dr. Ramji Mehrotra: A Pioneer in Cardiothoracic and Vascular Surgery Profile: Name:...",
//         hospital: "BLK-Max Super Speciality Hospital",
//         image: "",
//         page: "Page3",
//         slug: "dr-ramji-mehrotra"
//     },
//     {
//         id: 52,
//         name: "Dr. Ramesh Sarin ip",
//         title: "Consultant in Surgical Oncology at Indraprastha Apollo Hospital, New Delhi",
//         description: "Dr. Ramesh Sarin Degrees: MBBS, MS, FRCS Work Experience: Over 40 years...",
//         hospital: "Apollo Hospital",
//         image: "",
//         page: "Page3",
//         slug: "dr-ramesh-sarin-ip"
//     },
//     {
//         id: 53,
//         name: "Dr. Ram Niwas Yadav",
//         title: "Consultant Urology",
//         description: " Dr. Ram Niwas Yadav Title: Consultant Urology Affiliation: Fortis Gurgaon Specialty:...",
//         hospital: "Fortis Memorial Research Institute",
//         image: "",
//         page: "Page3",
//         slug: "dr-ram-niwas-yadav"
//     },
//     {
//         id: 54,
//         name: "Dr. Ram Niwas Niwas Yadav",
//         title: "Consultant Urology | Fortis Gurgaon",
//         description: "Dr. Ram Niwas Niwas Yadav Consultant Urology | Fortis Gurgaon Expertise: Urology...",
//         hospital: "Fortis Memorial Research Institute",
//         image: "",
//         page: "Page3",
//         slug: "dr-ram-niwas-niwas-yadav"
//     },
//     {
//         id: 55,
//         name: "Dr. Rakesh Khazanchi",
//         title: "Head & Neck Reconstruction: He is a leader in the restoration of facial and neck regions, helping patients regain both form and function.",
//         description: "Dr. Rakesh Khazanchi: A Pioneer in Plastic Surgery ChairmanPlastic, Aesthetic and Reconstructive...",
//         hospital: "Medanta - The Medicity",
//         image: "",
//         page: "Page3",
//         slug: "dr-rakesh-khazanchi"
//     },
//     {
//         id: 56,
//         name: "Dr. Rajiv Parakh",
//         title: "Chairman - Peripheral Vascular and Endovascular Sciences Peripheral Vascular and Endovascular Sciences",
//         description: "Dr. Rajiv Parakh Chairman - Peripheral Vascular and Endovascular Sciences Peripheral Vascular...",
//         hospital: "Medanta - The Medicity",
//         image: "",
//         page: "Page3",
//         slug: "dr-rajiv-parakh"
//     },
//     {
//         id: 57,
//         name: "Dr. Rajesh Ahlawat",
//         title: "Specialist",
//         description: "Dr. Rajesh Ahlawat: A Pioneer in Urology and Renal Transplants Introduction Dr....",
//         hospital: "Medanta - The Medicity",
//         image: "",
//         page: "Page3",
//         slug: "dr-rajesh-ahlawat"
//     },
//     {
//         id: 58,
//         name: "Dr. Rajeev Agarwal",
//         title: "Senior Director - Breast Surgery",
//         description: "Dr. Rajeev Agarwal: A Pioneer in Breast Surgery and Surgical Oncology Full...",
//         hospital: "Medanta - The Medicity",
//         image: "",
//         page: "Page3",
//         slug: "dr-rajeev-agarwal"
//     },
//     {
//         id: 59,
//         name: "Dr. Rajagopalan Krishnan",
//         title: "Specialist",
//         description: "Dr. Rajagopalan Krishnan - Orthopaedics, Spine Surgery, Joint Replacement Surgery Experience...",
//         hospital: "Apollo Hospital",
//         image: "",
//         page: "Page3",
//         slug: "dr-rajagopalan-krishnan"
//     },
//     {
//         id: 60,
//         name: "Dr. Rahul Bhargava",
//         title: "Principal Director Hemato-Oncology",
//         description: "Dr. Rahul Bhargava Hospital: Fortis Memorial Hospital Specialization: Bone Marrow..",
//         hospital: "Fortis Memorial Research Institute",
//         image: "",
//         page: "Page3",
//         slug: "dr-rahul-bhargava"
//     },

//     // Page 4 Doctors (IDs 61-80)
//     {
//         id: 61,
//         name: "Dr. Purshotam Lal Metro",
//         title: "Specialist",
//         description: "Dr. Purshotam Lal: Revolutionizing Interventional Cardiology Internationally Acclaimed Interventional Cardiologist...",
//         hospital: "Metro hospital",
//         image: "",
//         page: "Page4",
//         slug: "dr-purshotam-lal-metro"
//     },
//     {
//         id: 62,
//         name: "Dr. Puneet Girdhaar",
//         title: "Principal Director & Head of Orthopedic Spine Surgery at BLK-Max Institute",
//         description: "Dr. Puneet Girdhar: Leading Name in Minimal Invasive Spine Surgery Qualifications: MBBS,...",
//         hospital: "Max Super Speciality Hospital",
//         image: "",
//         page: "Page4",
//         slug: "dr-puneet-girdhaar"
//     },
//     {
//         id: 63,
//         name: "Dr. Puneet Girdhar",
//         title: "Currently serving as the Principal Director & Head of Orthopedic Spine Surgery at BLK-Max Institute for Bone, Joint Replacement, Orthopedic Spine",
//         description: "Dr. Puneet Girdhar: A Leading Expert in Orthopedic Spine Surgery Role: Principal...",
//         hospital: "BLK-Max Super Speciality Hospital",
//         image: "",
//         page: "Page4",
//         slug: "dr-puneet-girdhaar"
//     },
//     {
//         id: 64,
//         name: "Dr. Prof. Raju Vaishya",
//         title: "Consultant at Indraprastha Apollo Hospitals (1996-present)",
//         description: "Dr. Prof. Raju Vaishya: Renowned Orthopaedic Surgeon in Delhi-NCR Education: MS (Orth)...",
//         hospital: "Apollo Hospital",
//         image: "",
//         page: "Page4",
//         slug: "dr-prof-raju-vaishya"
//     },
//     {
//         id: 65,
//         name: "Dr. Priya Tiwari",
//         title: "Head - Medical Oncology (Unit II)",
//         description: "Dr. Priya Tiwari Designation: Head - Medical Oncology (Unit II) Specialty: Oncology...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page4",
//         slug: "dr-priya-tiwari"
//     },
//     {
//         id: 66,
//         name: "Dr. Praveen Chandra",
//         title: "Chairman - Interventional & Structural Heart Cardiologist",
//         description: "Dr. Praveen Chandra Chairman - Interventional & Structural Heart Cardiologist...",
//         hospital: "Medanta - The Medicity",
//         image: "",
//         page: "Page4",
//         slug: "dr-praveen-chandra"
//     },
//     {
//         id: 67,
//         name: "Dr. Pradeep Kumar Bansal",
//         title: "Director of Urology at Fortis Gurgaon",
//         description: "Dr. Pradeep Kumar Bansal Position: Director of Urology at Fortis Gurgaon...",
//         hospital: "Fortis Memorial Research Institute",
//         image: "",
//         page: "Page4",
//         slug: "dr-pradeep-kumar-bansal"
//     },
//     {
//         id: 68,
//         name: "Dr. Prachi Benara",
//         title: "Consultant at Birla Fertility & IVF",
//         description: "Dr. Prachi Benara Consultant at Birla Fertility & IVF Qualifications: MBBS (Gold...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page4",
//         slug: "dr-pranchi-benara"
//     },
//     {
//         id: 69,
//         name: "Dr. Pooja Babbar",
//         title: "Consultant in the Department of Oncology",
//         description: "Dr. Pooja Babbar's Credentials: MBBS, MD, DM Medical Oncology Consultant in the...",
//         hospital: "Tata Memorial Hospital",
//         image: "",
//         page: "Page4",
//         slug: "dr-pooja-babbar"
//     },
//     {
//         id: 70,
//         name: "Dr. Pawan kumar Singh",
//         title: "Currently serving as the Director of the Centre for Bone Marrow Transplant at BLK-Max Super Speciality Hospital, New Delhi.",
//         description: "Dr. Pawan Kumar Singh: A Leading Expert in Bone Marrow Transplant Qualifications:...",
//         hospital: "BLK-Max Super Speciality Hospital",
//         image: "",
//         page: "Page4",
//         slug: "dr-pawan-kumar-singh"
//     },
//     {
//         id: 71,
//         name: "Dr. Parveen Yadav",
//         title: "Dr. Parveen Yadav is a Chief and Senior Consultant in Thoracic Surgery and Surgical Oncology at Artemis Hospital.",
//         description: "Dr. Parveen Yadav is a Chief and Senior Consultant in Thoracic Surgery...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page4",
//         slug: "dr-parveen-singh"
//     },
//     {
//         id: 72,
//         name: "Dr. P L Dhingra",
//         title: "Specialist",
//         description: "Dr. P L Dhingra: ENT Specialist Experience: 53+ years Education: MBBS DLO...",
//         hospital: "Apollo Hospital",
//         image: "",
//         page: "Page4",
//         slug: "dr-pl-dhingra"
//     },
//     {
//         id: 73,
//         name: "Dr. Nitin Sood",
//         title: "Director - Hemato Oncology & Bone Marrow Transplant",
//         description: "Dr. Nitin Sood Director - Hemato Oncology & Bone Marrow Transplant Medical...",
//         hospital: "",
//         image: "",
//         page: "Page4",
//         slug: "dr-nitin-sood"
//     },
//     {
//         id: 74,
//         name: "Dr. Neeraj Sanduja",
//         title: "Director & Senior Consultant at Delhi Retina Centre.",
//         description: "Dr. Neeraj Sanduja: A Renowned Eye Specialist Credentials: MS (PGIMS) FRCS (Glasgow)...",
//         hospital: "Fortis Memorial Research Institute",
//         image: "",
//         page: "Page4",
//         slug: "dr-neeraj-sanduja"
//     },
//     {
//         id: 75,
//         name: "Dr. Neeraj Bhalla",
//         title: "Senior Director at The BLK-Max Super Specialty Hospital since 2010.",
//         description: "Dr. Neeraj Bhalla: A Pioneer in Cardiology Professional Profile: Principal Director in...",
//         hospital: "BLK-Max Super Speciality Hospital",
//         image: "",
//         page: "Page4",
//         slug: "dr-neeraj-bhalla"
//     },
//     {
//         id: 76,
//         name: "Dr. Neelam Mohan",
//         title: "Dr. Neelam Mohan is a distinguished Pediatric Gastroenterologist and Hepatologist in India, with an impressive 23 years of experience as a consultant.",
//         description: "Dr. Neelam Mohan: Pioneer in Pediatric Gastroenterology and Hepatology Position...",
//         hospital: "Medanta - The Medicity",
//         image: "",
//         page: "Page4",
//         slug: "dr-neelam-mohan"
//     },
//     {
//         id: 77,
//         name: "Dr. Nargesh Agrawal",
//         title: "Consultant, Centre For Child Health, BLK-Max Super Speciality Hospital, Delhi",
//         description: "Dr. Nargesh Agrawal Name: Dr. Nargesh Agrawal Position: Consultant, Centre For Child...",
//         hospital: "BLK-Max Super Speciality Hospital",
//         image: "",
//         page: "Page4",
//         slug: "dr-nargesh-agrawal"
//     },
//     {
//         id: 78,
//         name: "Dr. Naresh Trehan",
//         title: "Chairman & Managing Director, Heart Institute, Medanta - The Medicity",
//         description: "Dr. Naresh Trehan About: Name: Dr. Naresh Trehan Position: Chairman & Managing...",
//         hospital: "Medanta - The Medicity",
//         image: "",
//         page: "Page4",
//         slug: "dr-naresh-trehan"
//     },
//     {
//         id: 79,
//         name: "Dr. Mansi Chowhan",
//         title: "Global Head-Neck Fellowship IFHNOS from Memorial Sloan Kettering Cancer Centre, New York",
//         description: "Dr. Mansi Chowhan Education and Training: MBBS from MGM Medical College, Indore...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page4",
//         slug: "dr-mansi-chowhan"
//     },
//     {
//         id: 80,
//         name: "Dr. Manoj Kumar Goel",
//         title: "Director & Unit Head Pulmonology at Fortis Gurgaon",
//         description: "Dr. Manoj Kumar Goel Position: Director & Unit Head Pulmonology at...",
//         hospital: "Fortis Memorial Research Institute",
//         image: "",
//         page: "Page4",
//         slug: "dr-manoj-kumar-goel"
//     },

//     // Page 5 Doctors (IDs 81-100)
//     {
//         id: 81,
//         name: "Dr. Mandeep Singh Malhotra",
//         title: "Specialist",
//         description: "Dr. Mandeep Singh Malhotra: A Pioneer in Oncology CK BIRLA HOSPITAL Dr....",
//         hospital: "CK Birla Hospital",
//         image: "",
//         page: "Page5",
//         slug: "dr-mandeep-singh-malhotra"
//     },
//     {
//         id: 82,
//         name: "Dr. Krishna Subramony Iyer fortis scort",
//         title: "Executive Director, Paediatric Cardio Thoracic Vascular Surgery",
//         description: "Dr. Krishna Subramony Iyer: A Pioneer in Paediatric Cardio Thoracic Vascular Surgery...",
//         hospital: "Escorts Heart Institute",
//         image: "",
//         page: "Page5",
//         slug: "dr-krishna-sbramony-iyer-fortis-scort"
//     },
//     {
//         id: 83,
//         name: "Dr. Kaberi Banerjee Advance Fertility",
//         title: "Clinical director of Advanced Fertility & Gynaecology Centre, New Delhi.",
//         description: "Dr. Kaberi Banerjee Specialty: Infertility & IVF Specialist Qualifications: MBBS...",
//         hospital: "Max Super Speciality Hospital",
//         image: "",
//         page: "Page5",
//         slug: "dr-kaberi-banerjee-advance-fertility"
//     },
//     {
//         id: 84,
//         name: "Dr. K R Vasudevan Jaypee",
//         title: "Specialist",
//         description: "Dr. K R Vasudevan: Liver Transplant Expert Surgical Gastroenterology Qualifications: MBBS, MS...",
//         hospital: "Jaypee Hospital",
//         image: "",
//         page: "Page5",
//         slug: "dr-kr-vasudevan-jaypee"
//     },
//     {
//         id: 85,
//         name: "Dr. K K Saxena ip",
//         title: "Cardiologist",
//         description: "Dr. K K Saxena Qualifications: MBBS MD - Medicine DM - Cardiology...",
//         hospital: "Apollo Hospital",
//         image: "",
//         page: "Page5",
//         slug: "dr-kk-saxena-ip"
//     },
//     {
//         id: 86,
//         name: "Dr. Jyoti Wadhwa",
//         title: "Vice-Chairperson & Head - Medical Oncology & Haematology",
//         description: "Dr. JYOTI WADHWA PARAS HOSPITAL • Vice-Chairperson & Head - Medical Oncology...",
//         hospital: "Paras Hospital",
//         image: "",
//         page: "Page5",
//         slug: "dr-jyoti-wadhwa"
//     },
//     {
//         id: 87,
//         name: "Dr. Jasjeet S Wasir",
//         title: "Director at the Division of Endocrinology and Diabetes at Medanta The Medicity, Gurugram.",
//         description: "Dr. Jasjeet S Wasir: Leading Endocrinologist at Medanta The Medicity Current Position...",
//         hospital: "Medanta - The Medicity",
//         image: "",
//         page: "Page5",
//         slug: "dr-jasjeet-s-wasir"
//     },
//     {
//         id: 88,
//         name: "Dr. Ishwar Bohra",
//         title: "Director, Centre for Orthopaedics, Institute for Bone, Joint Replacement, Orthopedics Spine & Sports Medicine, BLK-Max Super Speciality Hospital, New",
//         description: "Dr. Ishwar Bohra Expertise: Joint Replacement (specialization) Versatile and patient-centric...",
//         hospital: "BLK-Max Super Speciality Hospital",
//         image: "",
//         page: "Page5",
//         slug: "dr-ishwar-bohra"
//     },
//     {
//         id: 89,
//         name: "Dr. Hemant Sharma",
//         title: "Director & Head of Department of Trauma and Orthopaedics at Marengo Asia Hospitals, Gurugram",
//         description: "Dr. Hemant Sharma Specialization: Orthopaedics & Joint Replacement Experience:..",
//         hospital: "Asia Marengo Hospital",
//         image: "",
//         page: "Page5",
//         slug: "dr-hemant-sharma"
//     },
//     {
//         id: 90,
//         name: "Dr. Giriraj Bora",
//         title: "Chief - Liver Transplant & Sr. Consultant - GI & HPB Surgery",
//         description: "Dr. Giriraj Bora: Leading Expert in Liver Transplant and GI & HPB...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page5",
//         slug: "dr-giriraj-bora"
//     },
//     {
//         id: 91,
//         name: "Dr. Gaurav Kharya",
//         title: "Senior Consultant – Paediatric Oncology & Haematology",
//         description: "Training and Expertise: Dr. Kharya has received training both in India and...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page5",
//         slug: "dr-gaurav-kharya"
//     },
//     {
//         id: 92,
//         name: "Dr. Gaurav Dixit",
//         title: "Unit Head - Haemato Oncology",
//         description: "Dr. Gaurav Dixit Specialty: BMT, Haematopoietic Stem Cell Transplant, Hematology, Artemis...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page5",
//         slug: "dr-gaurav-dixit"
//     },
//     {
//         id: 93,
//         name: "Dr. Dharma Chaudhary BMT",
//         title: "Specialist",
//         description: "Dr. Dharma Chaudhary BMT Sanar Hospital: A Pioneer in Hematology & Marrow...",
//         hospital: "Sanar International Hospital",
//         image: "",
//         page: "Page5",
//         slug: "dr-dharma-chaudhary-bmt"
//     },
//     {
//         id: 94,
//         name: "Dr. Deepak Sarin",
//         title: "Specialist",
//         description: "Dr. Deepak Sarin - Vice Chairman and Head & Neck Onco Surgery...",
//         hospital: "BMT",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-deepak-sarin.png",
//         page: "Page5",
//         slug: "dr-deepak-sarin"
//     },
//     {
//         id: 95,
//         name: "Dr. Deepak Kumar Mishra",
//         title: "Specialist",
//         description: "BRIEF PROFILE Renowned orthopedic specialist in Faridabad. Holds MBBS and MS...",
//         hospital: "Artemis Hospital",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-deepak-kumar-mishra.png",
//         page: "Page5",
//         slug: "dr-deepak-kumar-sarim"
//     },
//     {
//         id: 96,
//         name: "Dr. Deepak Jha",
//         title: "Chief - Breast Surgery & Sr. Consultant: Surgical Oncology",
//         description: "Specialty: Breast Surgery, Oncology",
//         hospital: "Artemis Hospital",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-deepak-jha.png",
//         page: "Page5",
//         slug: "dr-deepak-jha"
//     },
//     {
//         id: 97,
//         name: "Dr. Biswajyoti Hazarika",
//         title: "Chief - Head & Neck Surgery",
//         description: "Dr. Biswajyoti Hazarika Specialty: Oncology",
//         hospital: "Artemis Hospital",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-biswajyoti-hazarika.png",
//         page: "Page5",
//         slug: "dr-biswajyoti-hazarika"
//     },
//     {
//         id: 98,
//         name: "Dr. Bhaba Nanda Das ip",
//         title: "Chief Cardiac Surgeon (CTVS)",
//         description: "Dr. Bhaba Nanda Das Qualifications: MBBS MS in General Surgery MCh...",
//         hospital: "Apollo Hospital",
//         image: "",
//         page: "Page5",
//         slug: "dr-bhaba-nanda-das-ip"
//     },
//     {
//         id: 99,
//         name: "Dr. Balbir Singh max saket",
//         title: "Chairman - Cardiac Sciences",
//         description: "Dr. Balbir Singh: A Profile in Cardiac Excellence Overview: Name: Dr. Balbir...",
//         hospital: "Max Super Speciality Hospital",
//         image: "",
//         page: "Page5",
//         slug: "dr-balbir-singh-max-saket"
//     },
//     {
//         id: 100,
//         name: "Dr. Avnish Seth VSM manipal",
//         title: "Head - Medical Gastroenterology Hepatology And Manipal Organ Sharing & Transplant",
//         description: "Dwarka - Delhi Dr. Avnish Seth VSM Head - Medical Gastroenterology Hepatology...",
//         hospital: "manipal hospital",
//         image: "",
//         page: "Page5",
//         slug: "dr-avnish-seth-vsm-manipal",
//     },

//     // Page 6 Doctors (IDs 101-120)
//     {
//         id: 101,
//         name: "Dr. Asoke Vaid",
//         title: "Chairman of Medical and Haemato Oncology at Cancer Institute, Gurugram",
//         description: "Dr. Asoke Vaid: A Profile Full Name: Dr. Ashok Kumar Vaid",
//         hospital: "Medanta",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-asoke-vaid.png",
//         page: "Page6",
//         slug: "dr-asoke-vaid"
//     },
//     {
//         id: 102,
//         name: "Dr. Ashok Seth fortis scort",
//         title: "He serves as the Chairman of Fortis Escorts Heart Institute in New Delhi.",
//         description: "Dr. Ashok Seth: A Distinguished Figure in Cardiac Sciences Dr. Ashok Seth...",
//         hospital: "Fortis Escorts Heart Institute",
//         image: "",
//         page: "Page6",
//         slug: "dr-ashok-seth-fortis-scort"
//     },
//     {
//         id: 103,
//         name: "Dr. Ashok seth fortis escort",
//         title: "CHAIRMAN CARDIAC SCIENCE, Fortis Okhla",
//         description: "Dr. Ashok Seth: Accomplished Cardiologist and Educator",
//         hospital: "Medanta",
//         image: "",
//         page: "Page6",
//         slug: "dr-ashok-seth-fortis-escort"
//     },
//     {
//         id: 104,
//         name: "Dr. Ashok Rajgopal",
//         title: "Group Chairman",
//         description: "Dr. Ashok Rajgopal: A Pioneer in Orthopaedic Surgery Institution: Institute Of Musculoskeletal...",
//         hospital: "Medanta",
//         image: "",
//         page: "Page6",
//         slug: "dr-ashok-rajgopal"
//     },
//     {
//         id: 105,
//         name: "Dr. Arvinder Singh Soin",
//         title: "Chairman, Institute of Liver Transplantation and Regenerative Medicine",
//         description: "Dr. Arvinder Singh Soin - Leading Liver Transplant Expert Name: Dr. Arvinder...",
//         hospital: "Medanta - The Medicity",
//         image: "",
//         page: "Page6",
//         slug: "dr-arvinder-singh-soin"
//     },
//     {
//         id: 106,
//         name: "Dr. Aru Chabra Handa",
//         title: "Specialist",
//         description: "Dr. Aru Chhabra Handa: Director of ENT and Head & Neck Surgery...",
//         hospital: "Medanta - The Medicity",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-aru-chhabra-handa.png",
//         page: "Page6",
//         slug: "dr-aru-chabra-handa"
//     },
//     {
//         id: 107,
//         name: "Dr. Anoop K Ganjoo",
//         title: "Specialist",
//         description: "Dr. Anoop K Ganjoo Highly experienced cardiothoracic surgeon with 44 years in...",
//         hospital: "Medanta",
//         image: "",
//         page: "Page6",
//         slug: "dr-anoop-k-ganjoo"
//     },
//     {
//         id: 108,
//         name: "Dr. Ankur Bahl",
//         title: "Senior Director Medical Oncology",
//         description: "Dr. Ankur Bahl Title: Senior Director Medical Oncology Affiliation: Fortis Gurgaon...",
//         hospital: "Medanta",
//         image: "",
//         page: "Page6",
//         slug: "dr-ankur-bahl"
//     },
//     {
//         id: 109,
//         name: "Dr. Anil Mandhani",
//         title: "Executive Director Urology at Fortis Gurgaon",
//         description: "Dr. Anil Mandhani is a trusted medical professional focused on patient-first outcomes...",
//         hospital: "Medanta",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-anil-mandhani.png",
//         page: "Page6",
//         slug: "dr-anil-mandhani"
//     },
//     {
//         id: 110,
//         name: "Dr. Anil Bhan",
//         title: "Specialist",
//         description: "Dr. Anil Bhan: A Renowned Cardiac Surgeon Innovative Pioneer: Dr. Anil Bhan...",
//         hospital: "Medanta",
//         image: "",
//         page: "Page6",
//         slug: "dr-anil-bhan"
//     },
//     {
//         id: 111,
//         name: "Dr. Anand Jaiswal",
//         title: "Specialist",
//         description: "Dr. Anand Jaiswal: A Renowned Expert in Respiratory Medicine Senior Director Respiratory...",
//         hospital: "Medanta",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-anand-jaiswal.png",
//         page: "Page6",
//         slug: "dr-anand-jaiswal"
//     },
//     {
//         id: 112,
//         name: "Dr. Amreen Singh",
//         title: "Specialist",
//         description: "Dr. Amreen Singh - Senior Consultant in Infertility and IVF M.B.B.S. -...",
//         hospital: "Medanta - Hospital",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-amreen-singh.png",
//         page: "Page6",
//         slug: "dr-amreen-singh"
//     },
//     {
//         id: 113,
//         name: "Dr. Amit Misri",
//         title: "Associate Director - Pediatrics Cardiology",
//         description: "Dr. Amit Misri is a trusted medical professional focused on patient-first outcomes...",
//         hospital: "Medanta Hospital",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-amit-misri.png",
//         page: "Page6",
//         slug: "dr-amit-misri"
//     },
//     {
//         id: 114,
//         name: "Dr. Amanjeet Singh",
//         title: "Director & Head of Colorectal Surgery at Medanta Hospital, Gurugram, South Delhi.",
//         description: "Dr. Amanjeet Singh: Pioneer in Colorectal Surgery",
//         hospital: "Medanta Hospital",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/dr-amanjeet-singh.png",
//         page: "Page6",
//         slug: "dr-amanjeet-singh"
//     },
//     {
//         id: 115,
//         name: "Dr. Adarsh Chaudhary",
//         title: "Chairman of GI Surgery, GI Oncology, and Bariatric Surgery at the Institute of Digestive and Hepatobiliary Sciences",
//         description: "Dr. Adarsh Chaudhary: A Renowned GI Surgeon Name: Dr. Adarsh Chaudhary Position:...",
//         hospital: "Medanta - The Medicity",
//         image: "",
//         page: "Page6",
//         slug: "dr-adarsh-chaudhary"
//     },
//     {
//         id: 116,
//         name: "Dr. Abhideep Chaudhary",
//         title: "Presently, he holds the position of Vice Chairman & HOD in HPB Surgery and Liver Transplantation at BLK-Max Super Speciality Hospital, New Delhi.",
//         description: "Dr. Abhideep Chaudhary is a prominent figure in the field of HPB...",
//         hospital: "BLK-Max Super Speciality Hospital",
//         image: "",
//         page: "Page6",
//         slug: "dr-abhideep-chaudhary"
//     },
//     {
//         id: 117,
//         name: "Dr. R Ranga Rao",
//         title: "Chairman - Paras Cancer Centre",
//         description: "Dr. R. Ranga Rao Hospital: Paras Hospital Position: Chairman - Paras...",
//         hospital: "Paras Hospital",
//         image: "",
//         page: "Page6",
//         slug: "dr-r-ranga-rao"
//     },
//     {
//         id: 118,
//         name: "Dr. Neerav Goyal",
//         title: "Head – DNB (Surgery) DNB (G.I. Surgery), MNAMS",
//         description: "Neerav Goyal Title: Head – DNB (Surgery) DNB (G.I. Surgery), MNAMS...",
//         hospital: "Apollo Hospital",
//         image: "",
//         page: "Page6",
//         slug: "dr-neerav-goyal"
//     },
//     {
//         id: 119,
//         name: "Dr. Prathap C Reddy",
//         title: "Dr. Prathap C Reddy, Founder Chairman, received the Padma Vibhushan, India's second highest civilian award.",
//         description: "Apollo Hospitals founded in 1983 by Dr. Prathap C Reddy, a healthcare...",
//         hospital: "Apollo Hospital",
//         image: "",
//         page: "Page6",
//         slug: "dr-prathap-c-reddy"
//     },
//     {
//         id: 120,
//         name: "Dr. Suraj Munjal",
//         title: "Specialist",
//         description: "About Doctor Suraj Munjal Started his Ophthalmology career in 2009. Specializes in...",
//         hospital: "Spectra Eye Centers",
//         image: "",
//         page: "Page6",
//         slug: "dr-suraj-munjal"
//     },

//     // Page 7 Doctors (IDs 121-140)
//     {
//         id: 121,
//         name: "Dr. Anish Gupta",
//         title: "Dr. Anish Gupta is a skilled and well-known Ear, Nose, and Throat (ENT) specialist as well as a Head & Neck surgeon based in Gurgaon.",
//         description: "Dr. Anish Gupta CK Birla - Expert ENT Specialist and Surgeon Dr....",
//         hospital: "CK Birla Hospital",
//         image: "https://indiamedtrip.com/assets/uploads/doctors/upload_6977a7aacbd3d1.80217198.webp",
//         page: "Page7",
//         slug: "dr-anish-gupta"
//     },
//     {
//         id: 122,
//         name: "Dr. Vinay Samuel Gaikwad",
//         title: "Specialist",
//         description: "Dr. Vinay Samuel Gaikwad at CK Birla Hospital Education and Training: Holds...",
//         hospital: "Spectra Eye Centers",
//         image: "",
//         page: "Page7",
//         slug: "dr-vinay-samuel-gaikwad"
//     },
//     {
//         id: 123,
//         name: "Dr. Udgeath Dhir",
//         title: "Director & Head",
//         description: "Dr. Udgeath Dhir Institution: Fortis Memorial Research Institute Department: Cardiothoracic and...",
//         hospital: "Spectra Eye Centers",
//         image: "",
//         page: "Page7",
//         slug: "dr-udgeath-dhir"
//     },
//     {
//         id: 124,
//         name: "Dr. Sanjay Sarup",
//         title: "Head – Orthopaedics (Unit-II) and Chief – Paediatric Orthopaedics & Spine Surgery at Artemis Hospital.",
//         description: "Dr. Sanjay Sarup is a distinguished figure in the field of orthopaedic...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page7",
//         slug: "dr-sanjay-sarup"
//     },
//     {
//         id: 125,
//         name: "Dr. Raman Kant Agarwal",
//         title: "Senior Director, Institute Of Musculoskeletal Disorders and Orthopaedic",
//         description: "Dr. Raman Kant Aggarwal Medanta Hospital Senior Director, Institute Of Musculoskeletal Disorders...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page7",
//         slug: "dr-raman-kant-agarwal"
//     },
//     {
//         id: 126,
//         name: "Dr. Manoj Padman",
//         title: "Worked as Consultant - Pediatric Orthopedics at Sheffield Children's Hospital.",
//         description: "Dr. Manoj Padman Fortis Memorial Research Institute DIRECTOR PAEDIATRIC ORTHOPAEDICS Experience –...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page7",
//         slug: "dr-manoj-padman"
//     },
//     {
//         id: 127,
//         name: "Dr. Ips Oberoi",
//         title: "Role: Head of Orthopaedics Program and Lead Surgeon for Robotic Joint Replacement and Arthroscopy Procedures",
//         description: "Dr. I P S Oberoi: Leading Expert in Orthopaedics and Robotic Surgery...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page7",
//         slug: "dr-ips-oberoi"
//     },
//     {
//         id: 128,
//         name: "Dr. Hitesh Garg",
//         title: "Head - Ortho Spine Surgery",
//         description: "Head - Ortho Spine Surgery",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page7",
//         slug: "dr-hitesh-garg"
//     },
//     {
//         id: 129,
//         name: "Dr. Harnarayan Singh",
//         title: "Director and Head of Department, Neurosurgery and Spine Surgery",
//         description: "Dr. Harnarayan Singh Position: Director and Head of Department, Neurosurgery and...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page7",
//         slug: "dr-harnarayan-singh"
//     },
//     {
//         id: 130,
//         name: "Dr. Vs Mehta",
//         title: "Chairman Neurosciences",
//         description: "DR. V S MEHTA PARAS HOSPITAL Chairman Neurosciences Experience - 38 years...",
//         hospital: "Medanta - The Hospital",
//         image: "",
//         page: "Page7",
//         slug: "dr-vs-mehta"
//     },
//     {
//         id: 131,
//         name: "Dr. Rajeev Sood",
//         title: "Chairman - Urology & Renal Transplantation",
//         description: "DR. RAJEEV SOOD: Pioneering Urology and Renal Transplantation Profile: Name: Dr. Rajeev...",
//         hospital: "Spectra Eye Centers",
//         image: "",
//         page: "Page7",
//         slug: "dr-rajeev-sood"
//     },
//     {
//         id: 132,
//         name: "Dr. Suraj Munjal",
//         title: "Founder and CMD of The Sight Avenue Hospital",
//         description: "About Dr. Suraj Munjal • Began his Ophthalmology practice in 2009.",
//         hospital: "Spectra Eye Centers",
//         image: "",
//         page: "Page7",
//         slug: "dr-suraj-munjal"
//     },
//     {
//         id: 133,
//         name: "Dr. Akhil Govil",
//         title: "Cardiac Surgery",
//         description: "Cardiac surgery profile with extensive case exposure and experience in complex CTVS...",
//         hospital: "Sanar International Hospital",
//         image: "",
//         page: "Page7",
//         slug: "dr-akhil-govil"
//     },
//     {
//         id: 134,
//         name: "Dr. Rahul Naithani",
//         title: "Chief - Hematology, Oncology & Bone Marrow Transplant Artemis Hospitals, Gurgaon, INDIA",
//         description: "Dr. Rahul Naithani is a dynamic and accomplished clinical hematologist renowned...",
//         hospital: "Artemis Hospitals",
//         image: "",
//         page: "Page7",
//         slug: "dr-rahul-naithani"
//     },
//     {
//         id: 135,
//         name: "Dr. Vishal Arora",
//         title: "Head - Ophthalmology Artemis Hospital, Gurugram",
//         description: "Dr. Vishal Arora, an Ophthalmologist, completed his postgraduate studies in ophthalmology at Dr. R. P. Centre for Ophthalmic....",
//         hospital: "Artemis Hospital,",
//         image: "",
//         page: "Page7",
//         slug: "dr-vishal-arora"
//     },
//     {
//         id: 136,
//         name: "Dr. Surendra Nath khanna",
//         title: "Chairperson, Adult Cardiac Surgery & Heart - Lung Transplant Artemis Hospital, Gurugram",
//         description: "Dr. Surendra Nath Khanna is the Chairperson, Adult Cardiac Surgery & Heart - Lung Transplant at Artemis Hospital....",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page7",
//         slug: "dr-surendra-nath-khanna"
//     },
//     {
//         id: 137,
//         name: "Dr. Rajeev Yadav",
//         title: "Chairperson - Urology & Head - Urologic Oncology & Roboc Surgery Artemis Hospital, Gurugram",
//         description: "Dr. Rajiv Yadav has over two decades of experience in the treatment of Urological diseases i...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page7",
//         slug: "dr-rajeev-yadav"
//     },
//     {
//         id: 138,
//         name: "Dr. Aseem R. Srivastava",
//         title: "Head - paediatric Cardiac Surgery Artemis Hospital,Gurugram",
//         description: "Dr. Aseem R. Srivastava is a Senior Consultant in the Department of Pediatric Cardiothoracic Surgery at Artemis Hospital, Gurugram.",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page7",
//         slug: "dr-aseem-r-srivastava"
//     },
//     {
//         id: 139,
//         name: "Dr. Amit Kumar Chaurasia",
//         title: "Chief Cath Lab & TAVI - Cardiology (Unit II) Artemis Hospital, Gurugram",
//         description: "Dr. Amit Kumar Chaurasia is a dedicated intervenonal cardiologist with vast experience in Adult, Pediatric and Peripheral intervenons.",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page7",
//         slug: "dr-amit-kumar-chaurasia"
//     },
//     {
//         id: 140,
//         name: "Dr. Aditya Gupta profile",
//         title: "Co- chief Neurosurgery & CNS radiosurgery & Cyberknife Center Artemis Hospital",
//         description: "Dr. Aditya Gupta is an accomplished Neurosurgeon, has been a graduate and topper at All India Institute of Medical Sciences, New Delhi..",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page7",
//         slug: "dr-aditya-gupta-profile"
//     },

//     // Page 8 Doctors (IDs 141-151)
//     {
//         id: 141,
//         name: "Dr. Kartikeya Bhargava",
//         title: "Designation : Senior Director - Electrophysiology - Cardiac Care Qualification : D.N.B. (Cardiology) , M.D. (General Medicine) , M.B.B.S.",
//         description: "Doctor Kartikeya Bhargava has contributed to handling numerous complex medical cases in several hospitals....",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page8",
//         slug: "dr-kartikeya-bhargava"
//     },
//     {
//         id: 142,
//         name: "Dr. Manish Jain",
//         title: "Director - Nephrology - Kidney Transplant - Renal Care Qualification : Fellowship (Nephrology) , D.M. (Nephrology) , M.D. (General Medicine) ...",
//         description: "Dr Manish Jain began his professional career 1996 MBBS Graduate from PGIMS Rohtak and then did Post graduation MD (Medicine) a...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page8",
//         slug: "dr-manish-jain"
//     },
//     {
//         id: 143,
//         name: "Dr. Pawan Rawal",
//         title: "Senior Director - Gastroenterology - Gastrosciences Qualification : DM Gastroenterology PGIMER Chandigarh, MD GSVM Medical College Kanpur,...",
//         description: "Dr. Pawan Rawal is a distinguished Gastroenterologist and Hepatologist with over 18 years of experience in advanced Gastroenterology and therapeutic Endos...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page8",
//         slug: "dr-pawan-rawal"
//     },
//     {
//         id: 144,
//         name: "Dr. Rajiva Gupta",
//         title: "Vice Chairman - Rheumatology and Immunology Qualification : MRCP, (UK) , DNB , MD (Medicine) , MBBS",
//         description: "The current head of Medantas Division of Rheumatology and Clinical Immunology, Dr. Rajiva Gutpa completed his...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page8",
//         slug: "dr-rajiva-gupta"
//     },
//     {
//         id: 145,
//         name: "Dr. Ramkinkar Jha",
//         title: "Chief & Unit Head - Orthopaedics (Unit III) Artemis Hospital, Gurugram",
//         description: "Dr. Ramkinkar Jha is an accomplished Orthopaedic Surgeon with over two decades of rich experience at....",
//         hospital: "Medanta - The medicity",
//         image: "",
//         page: "Page8",
//         slug: "dr-ramkinkar-jha"
//     },
//     {
//         id: 146,
//         name: "Dr. Sanjay Gogoi",
//         title: "Chairman – Urology, Kidney Transplant & Uro-Oncology Qualification : MCH Urology - SGPGIMS, Lucknow, DNB Genito Urinary Surgery - National ..",
//         description: "Dr. Sanjay Gogoi is a highly accomplished urologist with a distinguished career. Dr. Gogoi has over 25 years of ex...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page8",
//         slug: "dr-sanjay-gogoi"
//     },
//     {
//         id: 147,
//         name: "Dr. Shashidhar TB",
//         title: "Head - Surgery (ENT) Artemis Hospital, Gurugram",
//         description: "Dr Shashidhar TB is an exceponally talented, hard working, dedicated consultant ENT and Head and...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page8",
//         slug: "dr-shashidhar-tb"
//     },
//     {
//         id: 148,
//         name: "Dr. Sumeet Agrawal",
//         title: "Head - Rheumatology & Clinical Immunology Artemis Hospital, Gurugram",
//         description: "Dr. Sumeet Agrawal Head - Rheumatology & Clinical Immunology Artemis Hospital, Gurugram",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page8",
//         slug: "dr-sumeet-agrawal"
//     },
//     {
//         id: 149,
//         name: "Dr. V P Singh",
//         title: "Chairman Qualification : DNB Neurosurgery , MCh Neurosurgery , MBBS",
//         description: "With about 30 years of experience, Dr V. P. Singhs competence spans all facets of neurosurgery - cranial...",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page8",
//         slug: "dr-vp-singh"
//     },
//     {
//         id: 150,
//         name: "Dr. Rajni Farmania",
//         title: "Consultant - Pediatric Neurology BLK- Max Center for child health BLK-Max super speciality hospital,New delhi",
//         description: "Dr. Rajni Farmania is a leading name when it comes to speciality treatment in India. She has been widely acknowledged for her versatile and patient-centric approach.",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page8",
//         slug: "dr-rajni-farmania"
//     },
//     {
//         id: 151,
//         name: "Dr. Tapan Chauhan",
//         title: "Specialist • CK Birla Hospital",
//         description: "Dr. Tapan Singh Chauhan is MCh Surgical Oncologist with special interest in Gastrointestinal and HPB Oncology.",
//         hospital: "Artemis Hospital",
//         image: "",
//         page: "Page8",
//         slug: "dr-tapan-chauhan"
//     }
// ];

// Pagination variables
let currentPage = 1;
let doctorsPerPage = 20;
let totalPages = Math.ceil(allDoctors.length / doctorsPerPage);
let filteredDoctors = [...allDoctors];
let searchTerm = '';

// DOM Elements
const doctorsContainer = document.getElementById('doctors-container');
const pageNumbersContainer = document.getElementById('page-numbers');
const prevBtn = document.querySelector('.prev-btn');
const nextBtn = document.querySelector('.next-btn');

// Initialize
// doctor-all.js - Simplified version for enhanced UX
document.addEventListener('DOMContentLoaded', function() {
    // Search functionality
    const searchForm = document.querySelector('.search-box');
    const searchInput = document.querySelector('.search-input');
    
    if (searchInput) {
        // Focus on search input
        searchInput.focus();
        
        // Clear search when clicking 'x' if empty
        searchInput.addEventListener('input', function() {
            const clearSearchLink = document.querySelector('.clear-search');
            if (this.value.trim() === '' && clearSearchLink) {
                window.location.href = clearSearchLink.href;
            }
        });
        
        // Search on Enter key
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter' && this.value.trim()) {
                this.form.submit();
            }
        });
    }
    
    // Doctor card interactions
    const doctorCards = document.querySelectorAll('.doctor-card');
    doctorCards.forEach(card => {
        card.addEventListener('click', function(e) {
            // Don't trigger if clicking on the view profile link
            if (!e.target.closest('.view-profile')) {
                const link = this.querySelector('.view-profile');
                if (link && link.href) {
                    window.location.href = link.href;
                }
            }
        });
        
        // Add hover effect
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-10px)';
            this.style.boxShadow = '0 15px 35px rgba(0, 0, 0, 0.12)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
            this.style.boxShadow = 'none';
        });
    });
    
    // Pagination smooth scroll
    const paginationLinks = document.querySelectorAll('.server-pagination a, .clear-search');
    paginationLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            // Only for same-page navigation
            if (this.href && this.href.includes(window.location.pathname)) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        });
    });
    
    // Handle image errors
    const doctorImages = document.querySelectorAll('.doctor-img img');
    doctorImages.forEach(img => {
        img.addEventListener('error', function() {
            this.src = 'https://via.placeholder.com/140x140/4f6df5/ffffff?text=DR';
        });
    });
});

// Display doctors for current page
function displayDoctors() {
    const startIndex = (currentPage - 1) * doctorsPerPage;
    const endIndex = startIndex + doctorsPerPage;
    const currentDoctors = filteredDoctors.slice(startIndex, endIndex);
    
    doctorsContainer.innerHTML = '';
    
    if (currentDoctors.length === 0) {
        doctorsContainer.innerHTML = `
            <div class="no-results" style="grid-column: 1 / -1; text-align: center; padding: 40px;">
                <h3>No doctors found</h3>
                <p>Try searching with different keywords</p>
            </div>
        `;
        return;
    }
    
    currentDoctors.forEach(doctor => {
        const doctorCard = createDoctorCard(doctor);
        doctorsContainer.appendChild(doctorCard);
    });
}

// Create doctor card HTML
function createDoctorCard(doctor) {
    const card = document.createElement('div');
    card.className = 'doctor-card';
    
    // Use placeholder image if no image URL
    const imageUrl = doctor.image || 'https://via.placeholder.com/140x140/4f6df5/ffffff?text=DR';
    
    // Generate Django URL using doctor ID
    const doctorUrl = `/doctors/${doctor.id}/`;
    
    card.innerHTML = `
        <span class="verified">✔ Verified</span>
        <div class="doctor-img">
            <img src="${imageUrl}" alt="${doctor.name}" onerror="this.src='https://via.placeholder.com/140x140/4f6df5/ffffff?text=DR'">
        </div>
        <h3>${doctor.name}</h3>
        <h4>${doctor.title}</h4>
        ${doctor.hospital ? `<span class="hospital">${doctor.hospital}</span>` : ''}
        <p>${doctor.description}</p>
        <a href="${doctorUrl}" class="view-profile">View Profile →</a>
    `;
    
    return card;
}

// Search doctors function
function searchDoctors() {
    const searchInput = document.getElementById('searchInput');
    if (!searchInput) return;
    
    const term = searchTerm.toLowerCase().trim();
    
    if (term === '') {
        filteredDoctors = [...allDoctors];
    } else {
        filteredDoctors = allDoctors.filter(doctor => 
            doctor.name.toLowerCase().includes(term) ||
            doctor.title.toLowerCase().includes(term) ||
            doctor.description.toLowerCase().includes(term) ||
            (doctor.hospital && doctor.hospital.toLowerCase().includes(term))
        );
    }
    
    currentPage = 1;
    totalPages = Math.ceil(filteredDoctors.length / doctorsPerPage);
    displayDoctors();
    setupPagination();
    updatePaginationButtons();
    updateURL();
}

// Setup pagination numbers
function setupPagination() {
    pageNumbersContainer.innerHTML = '';
    
    if (totalPages <= 1) return;
    
    // Show up to 7 page numbers
    let startPage = Math.max(1, currentPage - 3);
    let endPage = Math.min(totalPages, startPage + 6);
    
    // Adjust if we're near the beginning
    if (endPage - startPage < 6) {
        startPage = Math.max(1, endPage - 6);
    }
    
    // First page button
    if (startPage > 1) {
        const firstBtn = document.createElement('button');
        firstBtn.className = 'pg-btn';
        firstBtn.textContent = '1';
        firstBtn.addEventListener('click', () => goToPage(1));
        pageNumbersContainer.appendChild(firstBtn);
        
        if (startPage > 2) {
            const ellipsis = document.createElement('span');
            ellipsis.className = 'ellipsis';
            ellipsis.textContent = '...';
            pageNumbersContainer.appendChild(ellipsis);
        }
    }
    
    // Page number buttons
    for (let i = startPage; i <= endPage; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.className = 'pg-btn';
        if (i === currentPage) {
            pageBtn.classList.add('active');
        }
        pageBtn.textContent = i;
        pageBtn.addEventListener('click', () => goToPage(i));
        pageNumbersContainer.appendChild(pageBtn);
    }
    
    // Last page button
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            const ellipsis = document.createElement('span');
            ellipsis.className = 'ellipsis';
            ellipsis.textContent = '...';
            pageNumbersContainer.appendChild(ellipsis);
        }
        
        const lastBtn = document.createElement('button');
        lastBtn.className = 'pg-btn';
        lastBtn.textContent = totalPages;
        lastBtn.addEventListener('click', () => goToPage(totalPages));
        pageNumbersContainer.appendChild(lastBtn);
    }
}

// Go to specific page
function goToPage(page) {
    if (page < 1 || page > totalPages || page === currentPage) return;
    
    currentPage = page;
    displayDoctors();
    setupPagination();
    updatePaginationButtons();
    updateURL();
    
    // Scroll to top of doctors section
    document.querySelector('.doctors-section').scrollIntoView({ 
        behavior: 'smooth' 
    });
}

// Update prev/next buttons
function updatePaginationButtons() {
    prevBtn.disabled = currentPage === 1;
    nextBtn.disabled = currentPage === totalPages;
}

// Update URL
function updateURL() {
    const urlParams = new URLSearchParams();
    
    if (currentPage > 1) {
        urlParams.set('page', currentPage);
    }
    
    if (searchTerm) {
        urlParams.set('search', searchTerm);
    }
    
    const newUrl = `${window.location.pathname}${urlParams.toString() ? '?' + urlParams.toString() : ''}`;
    window.history.replaceState({}, '', newUrl);
}

// Event listeners for prev/next buttons
prevBtn.addEventListener('click', () => goToPage(currentPage - 1));
nextBtn.addEventListener('click', () => goToPage(currentPage + 1));

// Optional: Add keyboard navigation
document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' && currentPage > 1) {
        goToPage(currentPage - 1);
    } else if (e.key === 'ArrowRight' && currentPage < totalPages) {
        goToPage(currentPage + 1);
    }
});

// Add search functionality to doctor-all.html
function addSearchFunctionality() {
    const searchHTML = `
        <div class="doctor-search-container" style="max-width: 600px; margin: 30px auto 40px; padding: 0 20px;">
            <div class="search-box" style="position: relative;">
                <input type="text" id="doctorSearchInput" 
                       placeholder="Search doctors by name, specialty, or hospital..." 
                       style="width: 100%; padding: 15px 20px; border: 2px solid #e2e2e2; border-radius: 50px; font-size: 16px; outline: none; transition: all 0.3s;">
                <button onclick="searchDoctors()" 
                        style="position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: #4f6df5; color: white; border: none; padding: 10px 25px; border-radius: 25px; cursor: pointer; font-weight: 500;">
                    Search
                </button>
            </div>
        </div>
    `;
    
    const doctorsSection = document.querySelector('.doctors-section');
    if (doctorsSection) {
        doctorsSection.insertAdjacentHTML('beforebegin', searchHTML);
        
        // Add event listener for search input
        const searchInput = document.getElementById('doctorSearchInput');
        if (searchInput) {
            // Set value if search term exists
            if (searchTerm) {
                searchInput.value = searchTerm;
            }
            
            searchInput.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    searchTerm = this.value.trim();
                    searchDoctors();
                }
            });
            
            searchInput.addEventListener('input', function() {
                if (this.value.trim() === '') {
                    searchTerm = '';
                    filteredDoctors = [...allDoctors];
                    currentPage = 1;
                    displayDoctors();
                    setupPagination();
                    updatePaginationButtons();
                    updateURL();
                }
            });
        }
    }
}

// Initialize search functionality
document.addEventListener('DOMContentLoaded', addSearchFunctionality);

// Make functions available globally
window.searchDoctors = function() {
    const searchInput = document.getElementById('doctorSearchInput');
    if (searchInput) {
        searchTerm = searchInput.value.trim();
        searchDoctors();
    }
};

window.goToPage = goToPage;