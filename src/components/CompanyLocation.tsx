import React from 'react';
import { MapPin, ExternalLink } from 'lucide-react';

const MAPS_URL =
  'https://google.com';

const EMBED_URL =
  'https://google.com';

export const ContactLocationCard: React.FC = () => {
  return (
    <section className="max-w-5xl mx-auto my-10 p-6 md:p-8 bg-white rounded-3xl shadow-sm border border-slate-100 grid md:grid-cols-2 gap-6 items-center">
      <div className="space-y-4">
        <a
          href={MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 text-amber-700 text-xs font-semibold hover:bg-amber-100 transition"
        >
          <MapPin className="w-4 h-4 text-orange-600" />
          Company Location
        </a>

        <h3 className="text-2xl font-bold text-[#0B192C]">Wanderworldz</h3>

        <address className="not-italic text-sm text-slate-600 leading-relaxed">
          Landmark: Loyal Mill Colony,<br />
          Thirumalai Nagar, 2nd Street,<br />
          near Asia Forms, Kovilpatti,<br />
          Tamil Nadu - 628501,<br />
          India.
        </address>

        <div className="pt-1">
          <a
            href={MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B192C] text-white text-sm font-semibold hover:bg-orange-500 transition shadow"
          >
            <MapPin className="w-4 h-4" />
            Get Directions
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden border border-slate-200 h-64 w-full">
        <iframe
          title="Wanderworldz Office Location - Kovilpatti"
          width="100%"
          height="100%"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          src={EMBED_URL}
        />
      </div>
    </section>
  );
};

export const FooterLocationBlock: React.FC = () => {
  return (
    <div className="space-y-2.5 text-sm">
      <h4 className="font-bold text-white flex items-center gap-2">
        <a
          href={MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          title="Open Wanderworldz Kovilpatti on Google Maps"
          className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-500/20 text-amber-400 hover:bg-amber-500 hover:text-white transition"
        >
          <MapPin className="w-4 h-4" />
        </a>
        <span>Wanderworldz</span>
      </h4>

      <address className="not-italic text-slate-300 leading-relaxed">
        Landmark: Loyal Mill Colony,<br />
        Thirumalai Nagar, 2nd Street, near Asia Forms,<br />
        Kovilpatti, Tamil Nadu - 628501, India.
      </address>

      <a
        href={MAPS_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-amber-400 hover:text-amber-300 font-semibold transition"
      >
        Get Directions
        <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </div>
  );
};

export const CompanyLocation = ContactLocationCard;