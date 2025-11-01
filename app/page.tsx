
"use client";
import { useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function Home() {
  useEffect(() => {
    const test = async () => {
      const { data, error } = await supabase.from("polls").select("*").limit(1);
      console.log("supabase test:", { data, error });
    };
    test();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="max-w-md mx-auto p-8 bg-white rounded-lg shadow-sm text-center space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">
          PicNPoll is alive ✨
        </h1>
        <div className="space-y-3">
          <a
            href="/create"
            className="block w-full px-4 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            📊 Create Poll
          </a>
        </div>
        <p className="text-sm text-gray-600">
          Your Next.js + Supabase setup is working perfectly!
        </p>
      </div>
    </div>
  );
}
