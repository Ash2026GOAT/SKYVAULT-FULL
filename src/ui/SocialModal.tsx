import React, { useState } from 'react';
import { UserPlus, Users, Check, X, ArrowRight, Hash } from 'lucide-react';
import { GameModeId } from '../engine/GameModes';

export interface FriendEntry {
  username: string;
  rank: string;
  roomName: string;
  mode: GameModeId;
  online: boolean;
}

export interface SocialState {
  friends: FriendEntry[];
  requests: Array<{ username: string; rank: string }>;
  partyCode: string | null;
  partyMembers: string[];
}

export function createInitialSocialState(username: string): SocialState {
  return {
    friends: [],
    requests: [],
    partyCode: null,
    partyMembers: [username],
  };
}

interface SocialPanelProps {
  social: SocialState;
  username: string;
  onAddFriend: (name: string) => void;
  onAcceptRequest: (name: string) => void;
  onDeclineRequest: (name: string) => void;
  onCreateParty: () => void;
  onJoinParty: (code: string) => void;
  onLeaveParty: () => void;
  onJoinFriend: (friend: FriendEntry) => void;
}

export const SocialPanel: React.FC<SocialPanelProps> = ({
  social,
  onAddFriend,
  onAcceptRequest,
  onDeclineRequest,
  onCreateParty,
  onJoinParty,
  onLeaveParty,
  onJoinFriend,
}) => {
  const [friendInput, setFriendInput] = useState('');
  const [partyInput, setPartyInput] = useState('');

  const submitFriend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = friendInput.trim();
    if (!trimmed) return;
    onAddFriend(trimmed);
    setFriendInput('');
  };

  const submitParty = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = partyInput.trim().toUpperCase();
    if (!trimmed) return;
    onJoinParty(trimmed.startsWith('#') ? trimmed : `#${trimmed}`);
    setPartyInput('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Left: Friends & 1-Click Join */}
      <div className="space-y-4">
        <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-slate-100 mb-3">Add Friend</h3>
          <form onSubmit={submitFriend} className="flex gap-2">
            <input
              type="text"
              value={friendInput}
              onChange={(e) => setFriendInput(e.target.value)}
              placeholder="Enter player username..."
              maxLength={16}
              className="flex-1 bg-[#0b1422] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </form>
        </div>

        <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-100">
              Friends ({social.friends.length})
            </h3>
            <span className="text-xs text-slate-400">1-Click Join</span>
          </div>
          {social.friends.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center bg-[#0d1829] border border-slate-800 rounded-lg px-3">
              No friends added yet. Enter a real player username above to add them.
            </p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {social.friends.map((f) => (
                <div
                  key={f.username}
                  className="flex items-center justify-between gap-2 bg-[#0d1829] border border-slate-800 rounded-lg px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {f.username}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {f.rank} · {f.roomName}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJoinFriend(f)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Join</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Party Code (#SKY1) & Friend Requests */}
      <div className="space-y-4">
        <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-slate-100">Party Squad</h3>
            </div>
            {social.partyCode && (
              <span className="font-mono-tabular text-xs font-bold text-emerald-400">
                Code: {social.partyCode}
              </span>
            )}
          </div>

          {!social.partyCode ? (
            <div className="space-y-3">
              <button
                type="button"
                onClick={onCreateParty}
                className="w-full py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
              >
                Create Party (#SKY1)
              </button>
              <form onSubmit={submitParty} className="flex gap-2">
                <div className="relative flex-1">
                  <Hash className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={partyInput}
                    onChange={(e) => setPartyInput(e.target.value)}
                    placeholder="Join code (e.g. SKY1)"
                    maxLength={8}
                    className="w-full bg-[#0b1422] border border-slate-700 rounded-lg pl-8 pr-3 py-2 text-xs text-slate-100 placeholder-slate-500 uppercase focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-100 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Join Code
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="bg-[#0d1829] border border-slate-800 rounded-lg p-3">
                <div className="text-[11px] text-slate-400 mb-1.5">
                  Active Party Members ({social.partyMembers.length}/4)
                </div>
                <div className="flex flex-wrap gap-2">
                  {social.partyMembers.map((member) => (
                    <span
                      key={member}
                      className="text-xs font-medium text-emerald-300 bg-emerald-950/60 border border-emerald-700/50 rounded-md px-2.5 py-1"
                    >
                      {member}
                    </span>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={onLeaveParty}
                className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700 transition-colors cursor-pointer"
              >
                Leave Party
              </button>
            </div>
          )}
        </div>

        <div className="bg-[#132238] border border-slate-700/70 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-slate-100 mb-3">
            Friend Requests ({social.requests.length})
          </h3>
          {social.requests.length === 0 ? (
            <p className="text-xs text-slate-400">No pending friend requests.</p>
          ) : (
            <div className="space-y-2">
              {social.requests.map((req) => (
                <div
                  key={req.username}
                  className="flex items-center justify-between gap-2 bg-[#0d1829] border border-slate-800 rounded-lg px-3 py-2"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-100">{req.username}</div>
                    <div className="text-[11px] text-slate-400">{req.rank}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onAcceptRequest(req.username)}
                      aria-label={`Accept ${req.username}`}
                      className="p-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeclineRequest(req.username)}
                      aria-label={`Decline ${req.username}`}
                      className="p-1.5 rounded-md bg-slate-800 hover:bg-rose-500/80 text-slate-300 hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface SocialModalProps extends SocialPanelProps {
  onClose: () => void;
}

export const SocialModal: React.FC<SocialModalProps> = ({ onClose, ...panelProps }) => {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-[#0f1929] border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#0c1422]">
          <div>
            <h2 className="font-display text-xl font-bold tracking-wide text-slate-100">
              Social, Friends & Party
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Add friends, manage party codes (#SKY1), and 1-click join active rooms
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <SocialPanel {...panelProps} />
        </div>
      </div>
    </div>
  );
};
