import React from 'react';

export default function ProductLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 animate-pulse">
      {/* Breadcrumb Skeleton */}
      <div className="flex items-center gap-2 mb-8">
        <div className="h-3 w-10 bg-neutral-200 rounded" />
        <div className="h-3 w-3 bg-neutral-200 rounded" />
        <div className="h-3 w-10 bg-neutral-200 rounded" />
        <div className="h-3 w-3 bg-neutral-200 rounded" />
        <div className="h-3 w-24 bg-neutral-200 rounded" />
        <div className="h-3 w-3 bg-neutral-200 rounded" />
        <div className="h-3 w-40 bg-neutral-200 rounded" />
      </div>

      {/* Main 2-column Showcase Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 mb-16">
        {/* Left: Gallery */}
        <div className="flex flex-col-reverse md:flex-row gap-4">
          <div className="flex md:flex-col gap-2 shrink-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg bg-neutral-100 border border-neutral-200" />
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg bg-neutral-100 border border-neutral-200" />
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg bg-neutral-100 border border-neutral-200" />
          </div>
          <div className="flex-1 aspect-square bg-neutral-100 rounded-2xl border border-neutral-200" />
        </div>

        {/* Right: Info & Purchase Controls */}
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="h-3 w-24 bg-neutral-200 rounded" />
            <div className="h-8 w-5/6 bg-neutral-200 rounded" />
            <div className="h-7 w-2/3 bg-neutral-200 rounded" />
            <div className="flex gap-4 pt-1">
              <div className="h-3 w-24 bg-neutral-100 rounded" />
              <div className="h-3 w-28 bg-neutral-100 rounded" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="h-3.5 w-full bg-neutral-100 rounded" />
            <div className="h-3.5 w-4/5 bg-neutral-100 rounded" />
          </div>

          <div className="border-t border-b border-neutral-100 py-5 space-y-2">
            <div className="h-9 w-36 bg-neutral-200 rounded" />
            <div className="h-3 w-48 bg-neutral-100 rounded" />
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-11 w-32 bg-neutral-100 border border-neutral-200 rounded-lg" />
              <div className="h-11 w-11 bg-neutral-100 border border-neutral-200 rounded-lg" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="h-12 bg-neutral-100 border-2 border-neutral-200 rounded-lg" />
              <div className="h-12 bg-neutral-900/15 rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
