// Transcribed from the supplied files in C:/portfolio/cert.
// Use null for unavailable metadata. A filename is not a verification URL.
export const certificateCategories = [
  { id: 'development', name: 'Development', icon: 'code', description: 'Flutter, Dart, React & Web Development' },
  { id: 'cloud-backend', name: 'Cloud & Backend', icon: 'cloud', description: 'Supabase, Firebase & Cloud Computing' },
  { id: 'achievements', name: 'Other Achievements', icon: 'award', description: 'Seminars, Workshops & Academic Achievements' }
];

export const certificates = [
  {
    id: 'javascript-essentials-1',
    title: 'JavaScript Essentials 1',
    issuer: 'Cisco Networking Academy',
    date: '2026-12-05',
    category: 'development',
    image: 'assets/certificates/javascript-essentials-1.webp',
    thumbnail: 'assets/certificates/javascript-essentials-1-thumb.webp',
    pdf: 'assets/certificates/javascript-essentials-1.pdf',
    credentialId: '5576edc6-4ff2-4479-82bb-13d878863a64',
    verificationUrl: 'https://www.netacad.com/recognitions/verify/5576edc6-4ff2-4479-82bb-13d878863a64'
  },
  {
    id: 'html-essentials',
    title: 'HTML Essentials',
    issuer: 'Cisco Networking Academy',
    date: '2026-12-04',
    category: 'development',
    image: 'assets/certificates/html-essentials.webp',
    thumbnail: 'assets/certificates/html-essentials-thumb.webp',
    pdf: 'assets/certificates/html-essentials.pdf',
    credentialId: '8466969e-af9a-4da0-a3df-f73cdfe1e9cd',
    verificationUrl: 'https://www.netacad.com/recognitions/verify/8466969e-af9a-4da0-a3df-f73cdfe1e9cd'
  },
  {
    id: 'aws-iam',
    title: 'Introduction to AWS Identity and Access Management (IAM)',
    issuer: 'AWS Training & Certification',
    date: '2026-11-09',
    category: 'cloud-backend',
    image: 'assets/certificates/aws-iam.webp',
    thumbnail: 'assets/certificates/aws-iam-thumb.webp',
    pdf: 'assets/certificates/aws-iam.pdf',
    credentialId: null,
    verificationUrl: null
  },
  {
    id: 'modern-ai',
    title: 'Introduction to Modern AI',
    issuer: 'Cisco Networking Academy',
    date: '2026-12-04',
    category: 'achievements',
    image: 'assets/certificates/modern-ai.webp',
    thumbnail: 'assets/certificates/modern-ai-thumb.webp',
    pdf: 'assets/certificates/modern-ai.pdf',
    credentialId: 'bb78a771-b10e-422f-93d4-f4c54affa12b',
    verificationUrl: 'https://www.netacad.com/recognitions/verify/bb78a771-b10e-422f-93d4-f4c54affa12b'
  },
  {
    id: 'asean-data-science',
    title: '2026 ASEAN Data Science Explorers Enablement Session — SAP Analytics Cloud and SAP Build Apps',
    issuer: 'SAP & ASEAN Foundation',
    // The certificate gives a year, but no day or month.
    date: '2026',
    category: 'achievements',
    image: 'assets/certificates/asean-data-science.jpg',
    thumbnail: 'assets/certificates/asean-data-science-thumb.webp',
    pdf: null,
    credentialId: null,
    verificationUrl: null
  }
];
