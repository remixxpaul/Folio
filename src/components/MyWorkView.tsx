import { useState } from 'react';
import type { ClaimMode, Job } from '../types';
import { JobSlip } from './JobSlip';

interface MyWorkViewProps {
  isSignedIn: boolean;
  postedJobs: Job[];
  assignedJobs: Job[];
  loading: boolean;
  reviewCountEarned: number;
  onSignIn: () => void;
  onPostJob: (presetMode?: ClaimMode) => void;
  onSelectJob: (job: Job) => void;
  onBrowseHome: () => void;
}

export function MyWorkView({
  isSignedIn,
  postedJobs,
  assignedJobs,
  loading,
  reviewCountEarned,
  onSignIn,
  onPostJob,
  onSelectJob,
  onBrowseHome,
}: MyWorkViewProps) {
  const [segment, setSegment] = useState<'posted' | 'taken'>('posted');

  if (!isSignedIn) {
    return (
      <section className="max-w-[900px] mx-auto px-5 sm:px-8 py-20 text-center">
        <p className="text-xs font-mono text-[#B43B1A] mb-2">Bids &amp; jobs</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#14110F] dark:text-white mb-3">
          Track active bids and hired work
        </h1>
        <p className="text-sm text-[#61564E] dark:text-[#A99E95] max-w-md mx-auto mb-8 leading-relaxed">
          Log in to review competing lowest-price worker bids, unlock private job addresses, and leave reviews after work completes.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="px-6 py-3 text-sm font-semibold bg-[#B43B1A] hover:bg-[#993014] text-white rounded-xl transition-colors cursor-pointer"
        >
          Log in or Sign up
        </button>
      </section>
    );
  }

  const openBidsCount = postedJobs.filter((j) => j.status === 'open' && j.claimMode === 'bid').length;
  const activeCount =
    postedJobs.filter((j) => j.status === 'assigned').length +
    assignedJobs.filter((j) => j.status === 'assigned').length;
  const completedCount =
    postedJobs.filter((j) => j.status === 'completed').length +
    assignedJobs.filter((j) => j.status === 'completed').length;

  const activeList = segment === 'posted' ? postedJobs : assignedJobs;

  return (
    <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10 pb-20 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#B43B1A] mb-1.5">Activity</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#14110F] dark:text-white">
            Bids &amp; jobs
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onPostJob('bid')}
          className="px-4 py-2.5 text-sm font-semibold bg-[#B43B1A] hover:bg-[#993014] text-white rounded-xl transition-colors cursor-pointer"
        >
          New reverse bid
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-5 py-5 border-y border-[#E8E2DC] dark:border-[#24322A]">
        <div>
          <p className="font-mono text-2xl font-semibold text-[#14110F] dark:text-white tabular-nums">
            {openBidsCount}
          </p>
          <p className="text-xs text-[#61564E] dark:text-[#A99E95] mt-0.5">Open reverse bids</p>
        </div>
        <div>
          <p className="font-mono text-2xl font-semibold text-[#14110F] dark:text-white tabular-nums">
            {activeCount}
          </p>
          <p className="text-xs text-[#61564E] dark:text-[#A99E95] mt-0.5">In progress</p>
        </div>
        <div>
          <p className="font-mono text-2xl font-semibold text-[#14110F] dark:text-white tabular-nums">
            {completedCount}
          </p>
          <p className="text-xs text-[#61564E] dark:text-[#A99E95] mt-0.5">Completed</p>
        </div>
        <div>
          <p className="font-mono text-2xl font-semibold text-[#14110F] dark:text-white tabular-nums">
            {reviewCountEarned}
          </p>
          <p className="text-xs text-[#61564E] dark:text-[#A99E95] mt-0.5">Reviews earned</p>
        </div>
      </div>

      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFEAE4] dark:bg-[#171514] border border-transparent dark:border-[#2B2825]">
        <button
          type="button"
          onClick={() => setSegment('posted')}
          className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            segment === 'posted'
              ? 'bg-white dark:bg-[#2B2523] text-[#14110F] dark:text-white shadow-xs'
              : 'text-[#61564E] dark:text-[#A99E95]'
          }`}
        >
          Posted by me ({postedJobs.length})
        </button>
        <button
          type="button"
          onClick={() => setSegment('taken')}
          className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            segment === 'taken'
              ? 'bg-white dark:bg-[#2B2523] text-[#14110F] dark:text-white shadow-xs'
              : 'text-[#61564E] dark:text-[#A99E95]'
          }`}
        >
          Taken by me ({assignedJobs.length})
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl h-48 animate-pulse" />
          ))}
        </div>
      ) : activeList.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {activeList.map((job) => (
            <JobSlip key={job.id} job={job} onSelect={onSelectJob} showStatus />
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl px-6 py-14 text-center">
          <h2 className="text-xl font-semibold text-[#14110F] dark:text-white mb-2">
            {segment === 'posted' ? 'No jobs posted yet' : 'No jobs taken yet'}
          </h2>
          <p className="text-sm text-[#61564E] dark:text-[#A99E95] max-w-md mx-auto mb-6">
            {segment === 'posted'
              ? 'Post a job or reverse-bid ceiling so nearby workers can compete for your work.'
              : 'Explore Home to place bids or claim instant jobs nearby.'}
          </p>
          <button
            type="button"
            onClick={segment === 'posted' ? () => onPostJob('bid') : onBrowseHome}
            className="px-5 py-2.5 text-sm font-semibold bg-[#B43B1A] hover:bg-[#993014] text-white rounded-xl cursor-pointer"
          >
            {segment === 'posted' ? 'Create a reverse bid' : 'Explore home'}
          </button>
        </div>
      )}
    </section>
  );
}
