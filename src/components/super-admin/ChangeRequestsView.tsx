import { useState } from 'react';
import Alert from '@/components/common/Alert';
import OfficialDiff from '@/components/places/OfficialDiff';
import { useChangeRequests, usePlaces } from '@/lib/places';
import type { ChangeRequest, ChangeStatus } from '@/types/place';

const badge: Record<ChangeStatus, [string, string]> = {
  pending: ['Menunggu', 'bg-amber-50 text-amber-700'],
  approved: ['Disetujui', 'bg-emerald-50 text-emerald-700'],
  rejected: ['Ditolak', 'bg-rose-50 text-rose-700'],
};

type Props = {
  onDecide: (request: ChangeRequest, status: 'approved' | 'rejected', note: string) => void;
};

export default function ChangeRequestsView({ onDecide }: Props) {
  const requests = useChangeRequests();
  const places = usePlaces();
  const sorted = [...requests].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'));

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Perubahan Data Tempat</h1>
        <p className="text-sm text-slate-500">Data lama tetap berlaku sampai pengajuan disetujui.</p>
      </div>

      {sorted.length === 0 && (
        <p className="rounded-3xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-400">
          Belum ada pengajuan perubahan.
        </p>
      )}

      {sorted.map((request) => (
        <RequestCard
          key={request.id}
          request={request}
          placeName={places.find((place) => place.id === request.placeId)?.name ?? request.before.name}
          onDecide={onDecide}
        />
      ))}
    </div>
  );
}

function RequestCard({ request, placeName, onDecide }: { request: ChangeRequest; placeName: string } & Props) {
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [label, tone] = badge[request.status];

  const reject = () => {
    if (note.trim().length < 5) {
      setError('Tulis alasan penolakan (minimal 5 karakter).');
      return;
    }
    onDecide(request, 'rejected', note.trim());
  };

  return (
    <article className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-black text-slate-900">{placeName}</h2>
          <p className="text-xs text-slate-500">
            {request.requesterName} ({request.requesterEmail}) · {new Date(request.submittedAt).toLocaleDateString('id-ID')}
          </p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${tone}`}>{label}</span>
      </div>
      <p className="text-sm text-slate-600">
        <span className="font-bold">Alasan:</span> {request.reason}
      </p>
      <OfficialDiff before={request.before} after={request.after} />
      {request.reviewNote && <p className="text-xs text-slate-500">Catatan Super Admin: {request.reviewNote}</p>}

      {request.status === 'pending' && (
        <>
          {rejecting && (
            <textarea
              rows={2}
              autoFocus
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setError('');
              }}
              placeholder="Alasan penolakan"
              aria-label="Alasan penolakan"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#286EF2] focus:outline-none"
            />
          )}
          {error && <Alert tone="error">{error}</Alert>}
          <div className="flex flex-wrap gap-2">
            {rejecting ? (
              <>
                <button type="button" onClick={reject} className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700">
                  Kirim Penolakan
                </button>
                <button type="button" onClick={() => setRejecting(false)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600">
                  Batal
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => onDecide(request, 'approved', '')} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700">
                  Setujui
                </button>
                <button type="button" onClick={() => setRejecting(true)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50">
                  Tolak
                </button>
              </>
            )}
          </div>
        </>
      )}
    </article>
  );
}
