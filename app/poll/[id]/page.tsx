"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useParams } from "next/navigation";

type Poll = {
  id: string;
  question: string;
  image_url: string | null;
  created_at: string;
};

type Option = {
  id: string;
  poll_id: string;
  option_text: string;
  votes: number;
};

export default function PollPage() {
  const params = useParams();
  const pollId = params.id as string;
  
  const [poll, setPoll] = useState<Poll | null>(null);
  const [options, setOptions] = useState<Option[]>([]);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);

  useEffect(() => {
    if (!pollId) return;
    
    const fetchPoll = async () => {
      const { data: pollData, error: pollError } = await supabase
        .from("polls")
        .select("*")
        .eq("id", pollId)
        .single();

      if (pollError) {
        console.error("Error fetching poll:", pollError);
        return;
      }

      const { data: optionsData, error: optionsError } = await supabase
        .from("options")
        .select("*")
        .eq("poll_id", pollId)
        .order("option_text");

      if (optionsError) {
        console.error("Error fetching options:", optionsError);
        return;
      }

      setPoll(pollData);
      setOptions(optionsData || []);
      setLoading(false);
    };

    fetchPoll();
  }, [pollId]);

  const handleVote = async (optionId: string) => {
    if (hasVoted || voting) return;
    
    setVoting(true);
    
    const { error } = await supabase
      .from("options")
      .update({ votes: options.find(o => o.id === optionId)!.votes + 1 })
      .eq("id", optionId);

    if (error) {
      console.error("Error voting:", error);
    } else {
      setHasVoted(true);
      // Refresh options to show updated vote counts
      const { data: updatedOptions } = await supabase
        .from("options")
        .select("*")
        .eq("poll_id", pollId)
        .order("option_text");
      
      if (updatedOptions) {
        setOptions(updatedOptions);
      }
    }
    
    setVoting(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading poll...</p>
        </div>
      </div>
    );
  }

  if (!poll) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Poll Not Found</h1>
          <p className="text-gray-600 mb-4">This poll doesn't exist or has been removed.</p>
          <a
            href="/create"
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Create New Poll
          </a>
        </div>
      </div>
    );
  }

  const totalVotes = options.reduce((sum, option) => sum + option.votes, 0);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-sm p-6">
          {/* Display image if it exists */}
          {poll?.image_url && (
            <img 
              src={poll.image_url} 
              alt="" 
              className="mb-4 max-h-64 object-contain rounded border mx-auto" 
            />
          )}
          
          <h1 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            {poll.question}
          </h1>

          <div className="space-y-3">
            {options.map((option) => {
              const percentage = totalVotes > 0 ? Math.round((option.votes / totalVotes) * 100) : 0;
              
              return (
                <button
                  key={option.id}
                  onClick={() => handleVote(option.id)}
                  disabled={hasVoted || voting}
                  className={`w-full p-4 rounded-lg border-2 transition-all ${
                    hasVoted
                      ? "cursor-default"
                      : "hover:border-blue-300 hover:bg-blue-50 cursor-pointer"
                  } ${voting ? "opacity-50" : ""}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-left">{option.option_text}</span>
                    <div className="text-right">
                      <div className="text-sm text-gray-600">{option.votes} votes</div>
                      {hasVoted && (
                        <div className="text-xs text-gray-500">{percentage}%</div>
                      )}
                    </div>
                  </div>
                  
                  {/* Progress bar (only show after voting) */}
                  {hasVoted && (
                    <div className="mt-2 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {hasVoted && (
            <div className="mt-6 text-center text-gray-600">
              <p>Thanks for voting! Total votes: {totalVotes}</p>
            </div>
          )}

          {voting && (
            <div className="mt-4 text-center text-gray-600">
              <p>Recording your vote...</p>
            </div>
          )}

          <div className="mt-8 text-center">
            <a
              href="/create"
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
            >
              Create Another Poll
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
