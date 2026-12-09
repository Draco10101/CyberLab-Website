import type { InquiryType, SystemBuildSpec } from '../utils/portalLogic';

export interface ServiceCategory {
  id: string;
  number: string;
  title: string;
  summary: string;
  inquiryPreset: InquiryType;
  deliverables: string[];
  turnaround: string;
}

export const ROCKS_COMPANY = {
  name: 'Rocks Computers',
  shortMark: 'RC',
  established: 2010,
  vision:
    'Deliver total computer support and IT solutions for SMEs, B2B clients, and community users.',
  purposeAndMission:
    'Emphasize pride, service, workmanship, long-term customer trust, team growth, open communication, supplier relationships, and shareholder value.',
  audience: [
    {
      segment: 'Government Departments',
      detail: 'Compliant procurement, fleet servicing, and structured network rollouts.',
    },
    {
      segment: 'Corporate Businesses',
      detail: 'Managed IT monitoring, SLA-backed maintenance, and commercial credit accounts.',
    },
    {
      segment: 'Small-to-Medium Businesses',
      detail: 'One-stop hardware supply, POS installations, and proactive workstation support.',
    },
    {
      segment: 'Home Computer Users',
      detail: 'Fast diagnostics, screen/keyboard repairs, malware removal, and custom PCs.',
    },
  ],
  contact: {
    address: '34 Bear Street, Kuruman, Northern Cape, South Africa',
    phones: ['+27 68 043 4952', '+27 63 698 2497', '+27 84 030 6026'],
    email: 'rockscomputerslee@gmail.com',
    website: 'www.rockscomputers.co.zw',
    courierNote:
      'Commercial logistics cover local Kuruman dispatch and regional courier coordination (including documented Sydney courier dispatch references alongside South African operations).',
  },
};

export const ROCKS_SERVICES: ServiceCategory[] = [
  {
    id: 'repairs',
    number: '01',
    title: 'Repairs & Maintenance',
    summary:
      'Diagnostic bench repair for individual machines and high-volume commercial fleets, resolving hardware faults, OS failures, and malware infections.',
    inquiryPreset: 'Repairs & Troubleshooting',
    turnaround: 'Same-day diagnostics · Volume fleet SLAs',
    deliverables: [
      'Desktop and laptop hardware repairs including LCD screen and keyboard replacements',
      'Large-volume corporate and institutional repair batches',
      'Virus, malware, and spyware removal with full system cleaning',
      'Operating system upgrades (including legacy Windows 7 migrations and current OS builds)',
      'Deep fault troubleshooting: freezing, unexpected reboots, no power or no display, POST error beeps, and Blue Screen of Death (BSOD) recovery',
    ],
  },
  {
    id: 'setup',
    number: '02',
    title: 'Setup & Upgrades',
    summary:
      'Turnkey workstation commissioning, safe data migration, peripheral integration, and component-level performance upgrades.',
    inquiryPreset: 'Hardware & Networking Quote',
    turnaround: 'Ready-to-work deployment · Zero data loss workflow',
    deliverables: [
      'Complete new computer setup and user profile provisioning',
      'Wired and wireless internet connectivity and business email configuration',
      'Printer, scanner, and automated backup device setup',
      'Secure data transfer between legacy machines and replacement workstations',
      'Component upgrades: RAM expansion, hard disk / SSD storage, video card, and CPU upgrades',
    ],
  },
  {
    id: 'networking',
    number: '03',
    title: 'Networking & Infrastructure',
    summary:
      'End-to-end office connectivity from structured physical cabling and router hardware supply to remote branch access.',
    inquiryPreset: 'Hardware & Networking Quote',
    turnaround: 'Site survey · Structured cabling & hardware supply',
    deliverables: [
      'Local area network (LAN) architecture design and structured cabling installation',
      'Commercial hardware supply: desktop PCs, notebooks, printers, modems, and routers',
      'Connectivity troubleshooting, packet loss diagnostics, and network expansion',
      'Secure remote connectivity setup for distributed staff and branch offices',
    ],
  },
  {
    id: 'managed-it',
    number: '04',
    title: 'Managed IT Services',
    summary:
      'Predictable monthly IT oversight powered by System Manager telemetry, proactive patching, and continuous hardware health monitoring.',
    inquiryPreset: 'Managed IT Services',
    turnaround: '24-hour monitoring · Monthly flat-fee plan',
    deliverables: [
      'Initial IT facility audits with comprehensive written diagnostic reports',
      'Daily remote monitoring via System Manager and 24-hour system uptime oversight',
      'Automated OS patch management and managed antivirus protection',
      'Proactive hard disk drive (HDD) health monitoring and hardware change notifications',
      'Remote helpdesk support, scheduled application deployment, and executive management reports for a monthly fee',
    ],
  },
  {
    id: 'additional',
    number: '05',
    title: 'POS, Labs & Software',
    summary:
      'Specialized commercial rollouts covering retail Point of Sale stations, institutional computer labs, imaging fleets, and bespoke software.',
    inquiryPreset: 'Hardware & Networking Quote',
    turnaround: 'Turnkey project delivery',
    deliverables: [
      'Commercial printer and photocopier sales, servicing, and maintenance contracts',
      'Point of Sale (POS) terminal and receipt hardware installation for retail counters',
      'Multi-seat computer lab design, cabling, and workstation provisioning',
      'Custom business software development tailored to local operational workflows',
    ],
  },
];

export const CUSTOM_SYSTEM_BUILDS: SystemBuildSpec[] = [
  {
    id: 'home-office',
    label: 'Home Office',
    audience: 'Everyday productivity, remote schooling, and household administration',
    processor: 'Intel Core i3 / Pentium Desktop Series',
    motherboard: 'Gigabyte Micro-ATX Reliability Board',
    memory: '8 GB Corsair DDR4 Memory',
    storage: '500 GB / 1 TB Seagate Drive or SSD Boot Option',
    warranty: '1-Year Standard Hardware Warranty',
    supportModel: 'Pick-and-return bench servicing in Kuruman',
  },
  {
    id: 'small-business',
    label: 'Small Business',
    audience: 'Accounting desks, POS back-office, and multi-tab administrative workloads',
    processor: 'Intel Core i5 Business Series',
    motherboard: 'Gigabyte Ultra Durable Business Motherboard',
    memory: '16 GB Corsair Dual-Channel Memory',
    storage: '1 TB Seagate Enterprise-Grade Storage',
    warranty: '1- to 2-Year Commercial Warranty',
    supportModel: 'Advanced replacement or pick-and-return coverage',
  },
  {
    id: 'gaming',
    label: 'Gaming & Graphics',
    audience: 'High-frame-rate gaming, CAD rendering, and video workloads',
    processor: 'Intel Core i7 High-Clock Processor',
    motherboard: 'Gigabyte Performance ATX Motherboard',
    memory: '16 GB – 32 GB Corsair Vengeance Memory',
    storage: '2 TB Seagate High-Speed Hybrid / NVMe + HDD',
    warranty: '2-Year Component & Build Warranty',
    supportModel: 'Thermal stress-tested · Pick-and-return bench support',
  },
  {
    id: 'corporate',
    label: 'Corporate & Government',
    audience: 'Fleet standardization for departments, clinics, and multi-site offices',
    processor: 'Intel Core i5 / i7 vPro-Ready Configuration',
    motherboard: 'Gigabyte Commercial Fleet Platform',
    memory: '16 GB Corsair ECC/Standardized Memory',
    storage: '1 TB Seagate Drive + System Manager Agent',
    warranty: '2-Year Advanced Replacement Warranty',
    supportModel: 'Priority advanced replacement & Managed IT ready',
  },
];

export const FEATURED_BRANDS: string[] = [
  'Acer',
  'Seagate',
  'Hitachi',
  'Canon',
  'Sanyo',
  'Samsung',
  'HP',
  'Toshiba',
  'Gigabyte',
  'D-Link',
  'Brother',
  'Epson',
  'Lexmark',
  'Konica Minolta',
  'Buffalo',
];
