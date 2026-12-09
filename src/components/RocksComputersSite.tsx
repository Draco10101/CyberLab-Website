import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  Cpu,
  Globe,
  HardDrive,
  Mail,
  MapPin,
  Network,
  Phone,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import {
  CUSTOM_SYSTEM_BUILDS,
  FEATURED_BRANDS,
  ROCKS_COMPANY,
  ROCKS_SERVICES,
} from '../data/rocksData';
import {
  createReferenceCode,
  hasValidationErrors,
  validateInquiryForm,
  type InquiryFormInput,
  type InquiryType,
  type InquiryValidationErrors,
  type SiteId,
  type SubmittedInquiry,
  type SystemTierId,
} from '../utils/portalLogic';
import { MediaFrame } from './MediaFrame';
import { SiteSwitcherBar } from './SiteSwitcherBar';
import { TechnicalAdvisorPanel } from './TechnicalAdvisorPanel';
import type { DriveDraftPreset } from './GoogleDriveDrawer';

interface RocksComputersSiteProps {
  onSelectSite: (site: SiteId) => void;
  onOpenDrive: (draft?: DriveDraftPreset) => void;
}

const INQUIRY_STORAGE_KEY = 'rocks_computers_inquiries_v1';

const INQUIRY_TYPES: InquiryType[] = [
  'Repairs & Troubleshooting',
  'Managed IT Services',
  'Hardware & Networking Quote',
  'Commercial Credit Account',
];

const INITIAL_FORM: InquiryFormInput = {
  name: '',
  company: '',
  email: '',
  phone: '',
  inquiryType: 'Repairs & Troubleshooting',
  message: '',
};

function loadStoredInquiries(): SubmittedInquiry[] {
  try {
    const raw = window.localStorage.getItem(INQUIRY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function RocksComputersSite({ onSelectSite, onOpenDrive }: RocksComputersSiteProps) {
  const [activeServiceId, setActiveServiceId] = useState<string>(ROCKS_SERVICES[0].id);
  const [selectedBuildId, setSelectedBuildId] = useState<SystemTierId>('small-business');
  const [formInput, setFormInput] = useState<InquiryFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<InquiryValidationErrors>({});
  const [submittedInquiries, setSubmittedInquiries] = useState<SubmittedInquiry[]>(() =>
    loadStoredInquiries()
  );
  const [lastSubmittedRef, setLastSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(INQUIRY_STORAGE_KEY, JSON.stringify(submittedInquiries));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [submittedInquiries]);

  const activeService =
    ROCKS_SERVICES.find((service) => service.id === activeServiceId) ?? ROCKS_SERVICES[0];
  const selectedBuild =
    CUSTOM_SYSTEM_BUILDS.find((build) => build.id === selectedBuildId) ?? CUSTOM_SYSTEM_BUILDS[0];

  const handleRequestService = (preset: InquiryType, serviceTitle: string) => {
    setFormInput((prev) => ({
      ...prev,
      inquiryType: preset,
      message: prev.message.trim()
        ? prev.message
        : `Requesting information and availability for ${serviceTitle}.`,
    }));
    const target = document.getElementById('rc-contact');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateInquiryForm(formInput);
    setErrors(validation);
    if (hasValidationErrors(validation)) {
      return;
    }

    const referenceCode = createReferenceCode(submittedInquiries.length + 1);
    const entry: SubmittedInquiry = {
      ...formInput,
      id: `${Date.now()}-${referenceCode}`,
      referenceCode,
      submittedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setSubmittedInquiries((prev) => [entry, ...prev]);
    setLastSubmittedRef(referenceCode);
    setFormInput(INITIAL_FORM);
    setErrors({});
  };

  return (
    <div id="top" className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
      {/* HERO SECTION */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 lg:px-8 lg:pb-16 lg:pt-10">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <SiteSwitcherBar activeSite="rocks" onSelectSite={onSelectSite} variant="light" />
            <p className="text-xs font-medium text-slate-500">
              Established {ROCKS_COMPANY.established} · Kuruman, Northern Cape · South Africa
            </p>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <h1 className="text-balance text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">
                  Total Computer Support &amp; IT Solutions
                </h1>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                  {ROCKS_COMPANY.vision} Serving government departments, corporate enterprises,
                  SMEs, and home users with dependable hardware repairs, structured networking,
                  managed IT monitoring, and commercial supply.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#rc-contact"
                  className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  Request Service or Credit Account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="#rc-services"
                  className="inline-flex whitespace-nowrap shrink-0 items-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors duration-150 hover:border-slate-400 hover:bg-slate-50"
                >
                  Explore Capabilities
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <MediaFrame
                src="/src/assets/images/hero_rocks_workshop_1796391495603.jpg"
                alt="Rocks Computers IT workshop and enterprise server cabling bench"
                fallbackTitle="Rocks Computers Servicing & Networking Lab"
                variant="light"
                aspectClass="aspect-video lg:aspect-auto lg:h-full"
                className="min-h-[260px]"
              />
            </div>
          </div>

          {/* 4-Column Proof Strip */}
          <div className="mt-10 grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            <div className="p-5">
              <p className="tabular-nums text-2xl font-bold text-slate-950">Since 2010</p>
              <p className="mt-1 text-sm text-slate-600">Continuous IT &amp; hardware service</p>
            </div>
            <div className="p-5">
              <p className="tabular-nums text-2xl font-bold text-slate-950">24-Hour</p>
              <p className="mt-1 text-sm text-slate-600">System Manager remote monitoring</p>
            </div>
            <div className="p-5">
              <p className="tabular-nums text-2xl font-bold text-slate-950">1–2 Years</p>
              <p className="mt-1 text-sm text-slate-600">Warranty on custom-built PCs</p>
            </div>
            <div className="p-5">
              <p className="tabular-nums text-2xl font-bold text-slate-950">15+ Brands</p>
              <p className="mt-1 text-sm text-slate-600">Commercial &amp; credit supply</p>
            </div>
          </div>
        </div>
      </section>

      {/* CORE IDENTITY & AUDIENCE */}
      <section id="rc-identity" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase">
              Core Identity
            </p>
            <h2 className="text-balance mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Built on workmanship, trust, and long-term IT continuity
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              {ROCKS_COMPANY.purposeAndMission}
            </p>
            <div className="mt-6 border-t border-slate-200 pt-5">
              <p className="text-sm font-semibold text-slate-900">Our Vision</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {ROCKS_COMPANY.vision}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-6 py-4">
                <h3 className="text-base font-bold text-slate-950">Who We Serve</h3>
              </div>
              <div className="divide-y divide-slate-200">
                {ROCKS_COMPANY.audience.map((item, idx) => (
                  <div
                    key={item.segment}
                    className="grid grid-cols-1 gap-1.5 px-6 py-4 sm:grid-cols-12 sm:items-baseline sm:gap-6"
                  >
                    <div className="flex items-baseline gap-3 sm:col-span-5">
                      <span className="font-mono text-xs font-semibold tabular-nums text-blue-700">
                        0{idx + 1}.
                      </span>
                      <span className="font-semibold text-slate-900">{item.segment}</span>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-600 sm:col-span-7">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KEY SERVICES DIRECTORY */}
      <section id="rc-services" className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase">
              Key Services
            </p>
            <h2 className="text-balance mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              End-to-end bench repairs, networking, and Managed IT
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Select a service division below to inspect technical deliverables, troubleshooting
              coverage, and monthly management options.
            </p>
          </div>

          {/* Interactive Service Tabs */}
          <div
            role="tablist"
            aria-label="Service Categories"
            className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-4"
          >
            {ROCKS_SERVICES.map((service) => {
              const isSelected = service.id === activeService.id;
              return (
                <button
                  key={service.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveServiceId(service.id)}
                  className={`whitespace-nowrap shrink-0 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                    isSelected
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {service.number}. {service.title}
                </button>
              );
            })}
          </div>

          {/* Active Service Panel */}
          <div
            role="tabpanel"
            aria-label={activeService.title}
            className="mt-8 grid grid-cols-1 gap-8 rounded-xl border border-slate-200 bg-slate-50 p-6 sm:p-8 lg:grid-cols-12"
          >
            <div className="flex flex-col justify-between lg:col-span-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Wrench className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  <span>Division {activeService.number}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeService.turnaround}</span>
                </div>
                <h3 className="mt-3 text-2xl font-bold text-slate-950">{activeService.title}</h3>
                <p className="mt-3 text-base leading-relaxed text-slate-600">
                  {activeService.summary}
                </p>
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() =>
                    handleRequestService(activeService.inquiryPreset, activeService.title)
                  }
                  className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-slate-800"
                >
                  Inquire About {activeService.title}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-lg border border-slate-200 bg-white p-6">
                <h4 className="text-sm font-bold text-slate-900">Included Scope &amp; Deliverables</h4>
                <ul className="mt-4 divide-y divide-slate-100">
                  {activeService.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-3 py-3 text-sm text-slate-700">
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-blue-700"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Managed IT & System Manager Callout Summary */}
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <ShieldCheck className="h-5 w-5 text-blue-700" aria-hidden="true" />
              <h3 className="mt-3 text-base font-bold text-slate-950">System Manager Audits</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Initial facility audits with written diagnostic reports, daily remote monitoring,
                patch &amp; antivirus management, and HDD failure warnings.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <Network className="h-5 w-5 text-blue-700" aria-hidden="true" />
              <h3 className="mt-3 text-base font-bold text-slate-950">Structured Networking</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Complete network cabling, router &amp; modem supply, office expansion, and remote
                branch connectivity engineering.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <HardDrive className="h-5 w-5 text-blue-700" aria-hidden="true" />
              <h3 className="mt-3 text-base font-bold text-slate-950">POS, Labs &amp; Copiers</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Printer and photocopier sales &amp; repairs, Point of Sale installations, computer
                lab builds, and custom software development.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* COMMERCIAL & HARDWARE DETAILS */}
      <section id="rc-hardware" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <MediaFrame
              src="/src/assets/images/hardware_custom_build_1796391495257.jpg"
              alt="Custom desktop computer build with motherboard, heatsink, memory, and storage"
              fallbackTitle="Custom-Assembled Desktop Systems"
              variant="light"
              aspectClass="aspect-4/3 lg:aspect-auto lg:h-full"
              className="min-h-[260px]"
            />
          </div>

          <div className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase">
              Custom &amp; Branded Systems
            </p>
            <h2 className="text-balance mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Home-brand PCs built with proven components
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Assembled in-house using Gigabyte motherboards, Seagate hard disks, Intel CPUs, and
              Corsair memory—backed by a 1- to 2-year warranty (advanced replacement or
              pick-and-return).
            </p>

            {/* Tier Buttons */}
            <div
              role="tablist"
              aria-label="Custom System Tiers"
              className="mt-6 flex flex-wrap gap-2"
            >
              {CUSTOM_SYSTEM_BUILDS.map((build) => {
                const active = build.id === selectedBuild.id;
                return (
                  <button
                    key={build.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedBuildId(build.id)}
                    className={`whitespace-nowrap shrink-0 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors duration-150 ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {build.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-950">{selectedBuild.label} System</h3>
                  <p className="mt-0.5 text-sm text-slate-600">{selectedBuild.audience}</p>
                </div>
                <span className="font-mono text-xs font-semibold text-blue-700">
                  {selectedBuild.warranty}
                </span>
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-slate-500">Processor</dt>
                  <dd className="mt-1 flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Cpu className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    {selectedBuild.processor}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Motherboard</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">
                    {selectedBuild.motherboard}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Memory</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">
                    {selectedBuild.memory}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Storage &amp; Support</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">
                    {selectedBuild.storage}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                Warranty Terms: {selectedBuild.supportModel}
              </p>
            </div>
          </div>
        </div>

        {/* Featured Brands & Commercial Terms */}
        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <h3 className="text-base font-bold text-slate-950">Featured Hardware &amp; Print Brands</h3>
            <p className="mt-1 text-sm text-slate-600">
              Direct commercial sourcing across enterprise workstations, storage, networking, and
              multifunction office print hardware.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
              {FEATURED_BRANDS.map((brand) => (
                <div
                  key={brand}
                  className="flex items-center justify-center rounded-md border border-slate-200 bg-slate-50 px-2 py-2.5 text-center text-xs font-semibold text-slate-800"
                >
                  {brand}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <div className="flex items-center gap-2 text-blue-700">
              <Building2 className="h-5 w-5" aria-hidden="true" />
              <h3 className="text-base font-bold text-slate-950">Commercial Terms &amp; Supply</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Rocks Computers operates as a one-stop hardware and IT services supplier. Qualified
              commercial and government clients may apply for credit accounts or purchase on
              approved credit terms.
            </p>
            <p className="mt-3 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">
              {ROCKS_COMPANY.contact.courierNote}
            </p>
            <button
              type="button"
              onClick={() =>
                handleRequestService('Commercial Credit Account', 'Commercial Credit Account')
              }
              className="mt-5 inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-50"
            >
              Apply for Credit Account
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-14">
          <TechnicalAdvisorPanel site="rocks" variant="light" onSaveToDrive={onOpenDrive} />
        </div>
      </section>

      {/* CONTACT & INQUIRY FORM */}
      <section id="rc-contact" className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Contact Details */}
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase">
                Contact Information
              </p>
              <h2 className="text-balance mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                Speak with our Kuruman support desk
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Reach out for walk-in workshop repairs, business network rollouts, monthly Managed
                IT agreements, or commercial credit account onboarding.
              </p>

              <dl className="mt-8 space-y-5 border-t border-slate-200 pt-6 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold text-slate-900">Physical Address</dt>
                    <dd className="mt-0.5 text-slate-600">{ROCKS_COMPANY.contact.address}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold text-slate-900">Phone / Cell</dt>
                    <dd className="mt-0.5 font-mono text-xs tabular-nums text-slate-700">
                      {ROCKS_COMPANY.contact.phones.join(' | ')}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold text-slate-900">Email</dt>
                    <dd className="mt-0.5">
                      <a
                        href={`mailto:${ROCKS_COMPANY.contact.email}`}
                        className="text-blue-700 hover:underline"
                      >
                        {ROCKS_COMPANY.contact.email}
                      </a>
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Globe className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold text-slate-900">Website</dt>
                    <dd className="mt-0.5 text-slate-600">{ROCKS_COMPANY.contact.website}</dd>
                  </div>
                </div>
              </dl>
            </div>

            {/* Inquiry Form */}
            <div className="lg:col-span-7">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
                <h3 className="text-lg font-bold text-slate-950">
                  Service Request &amp; Credit Application
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Submit a ticket or commercial inquiry and receive an instant reference code.
                </p>

                {lastSubmittedRef && (
                  <div
                    role="status"
                    className="mt-4 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
                  >
                    Inquiry recorded with reference{' '}
                    <span className="font-mono font-semibold">{lastSubmittedRef}</span>. Our
                    Kuruman team will respond via your provided email or phone number.
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="rc-name"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Full Name *
                      </label>
                      <input
                        id="rc-name"
                        type="text"
                        value={formInput.name}
                        onChange={(e) =>
                          setFormInput((prev) => ({ ...prev, name: e.target.value }))
                        }
                        placeholder="e.g. Thabo Mokoena"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                      />
                      {errors.name && (
                        <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="rc-company"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Company / Department
                      </label>
                      <input
                        id="rc-company"
                        type="text"
                        value={formInput.company}
                        onChange={(e) =>
                          setFormInput((prev) => ({ ...prev, company: e.target.value }))
                        }
                        placeholder="Optional organization name"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="rc-email"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Email Address *
                      </label>
                      <input
                        id="rc-email"
                        type="email"
                        value={formInput.email}
                        onChange={(e) =>
                          setFormInput((prev) => ({ ...prev, email: e.target.value }))
                        }
                        placeholder="name@company.co.za"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                      />
                      {errors.email && (
                        <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                          {errors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="rc-phone"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Phone / Cell
                      </label>
                      <input
                        id="rc-phone"
                        type="tel"
                        value={formInput.phone}
                        onChange={(e) =>
                          setFormInput((prev) => ({ ...prev, phone: e.target.value }))
                        }
                        placeholder="+27 68 043 4952"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                      />
                      {errors.phone && (
                        <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                          {errors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="rc-type"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Inquiry Category
                    </label>
                    <select
                      id="rc-type"
                      value={formInput.inquiryType}
                      onChange={(e) =>
                        setFormInput((prev) => ({
                          ...prev,
                          inquiryType: e.target.value as InquiryType,
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                    >
                      {INQUIRY_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="rc-message"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Request Details *
                    </label>
                    <textarea
                      id="rc-message"
                      rows={3}
                      value={formInput.message}
                      onChange={(e) =>
                        setFormInput((prev) => ({ ...prev, message: e.target.value }))
                      }
                      placeholder="Describe the repair fault, network requirements, custom PC specs, or commercial credit request..."
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                    />
                    {errors.message && (
                      <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                        {errors.message}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <span className="text-xs text-slate-500">
                      Direct desk: {ROCKS_COMPANY.contact.email}
                    </span>
                    <button
                      type="submit"
                      className="inline-flex whitespace-nowrap shrink-0 items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                    >
                      Submit Inquiry
                    </button>
                  </div>
                </form>

                {/* Submitted Inquiries Log */}
                {submittedInquiries.length > 0 && (
                  <div className="mt-6 border-t border-slate-200 pt-5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
                        Recent Submitted Requests ({submittedInquiries.length})
                      </h4>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            const latest = submittedInquiries[0];
                            onOpenDrive({
                              name: `rocks-inquiry-${latest.referenceCode}.txt`,
                              content: `Rocks Computers Inquiry (${latest.referenceCode})\nName: ${latest.name}\nCompany: ${latest.company || 'N/A'}\nEmail: ${latest.email}\nPhone: ${latest.phone || 'N/A'}\nType: ${latest.inquiryType}\nSubmitted: ${latest.submittedAt}\n\nDetails:\n${latest.message}\n`,
                            });
                          }}
                          className="text-xs font-semibold text-blue-700 hover:underline"
                        >
                          Save Latest to Drive
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSubmittedInquiries([]);
                            setLastSubmittedRef(null);
                          }}
                          className="text-xs font-medium text-slate-500 hover:text-slate-800"
                        >
                          Clear History
                        </button>
                      </div>
                    </div>
                    <ul className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                      {submittedInquiries.slice(0, 3).map((item) => (
                        <li
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                        >
                          <div>
                            <span className="font-mono font-semibold text-blue-700">
                              {item.referenceCode}
                            </span>
                            <span className="mx-2 text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-semibold text-slate-900">{item.name}</span>
                            <span className="mx-2 text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-slate-600">{item.inquiryType}</span>
                          </div>
                          <span className="tabular-nums text-slate-500">{item.submittedAt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUIET FOOTER */}
      <footer className="border-t border-slate-200 bg-slate-950 text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>
            &copy; 2010–2026 Rocks Computers (RC) · 34 Bear Street, Kuruman, Northern Cape, South
            Africa
          </p>
          <button
            type="button"
            onClick={() => onSelectSite('draco')}
            className="whitespace-nowrap font-semibold text-sky-400 hover:underline"
          >
            Open Site 2: Draco Cyber Lab &rarr;
          </button>
        </div>
      </footer>
    </div>
  );
}
