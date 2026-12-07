import React, { useState, useRef, useLayoutEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ZoomIn, ZoomOut, Maximize2, Phone, HeartPulse, MapPin, X, Pencil } from 'lucide-react';
import { FamilyMember, Transaction, calculateAge, formatBDT, getMemberFinanceStats } from '../data/familyData';
import { PortraitAvatar } from './PortraitAvatar';
import { FAMILYHUB_MOTION } from '../motion/presets';

interface FamilyTreeViewProps {
  members: FamilyMember[];
  transactions: Transaction[];
  onOpenMedical: () => void;
  onEditMember: (member: FamilyMember) => void;
}

interface EdgePath {
  id: string;
  d: string;
  active: boolean;
  dashed?: boolean;
}

export const FamilyTreeView: React.FC<FamilyTreeViewProps> = ({
  members,
  transactions,
  onOpenMedical,
  onEditMember,
}) => {
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedId, setSelectedId] = useState<string | null>(
    members.find((m) => /self/i.test(m.relation))?.id || members[0]?.id || null
  );
  const [edges, setEdges] = useState<EdgePath[]>([]);

  const stageRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const selected = members.find((m) => m.id === selectedId) || null;

  // Categorize generations cleanly (memoized so references stay stable)
  const { parents, selfNode, spouses, siblings, children, others } = useMemo(() => {
    const p = members.filter((m) => /father|mother|parent/i.test(m.relation));
    const s = members.find((m) => /^self$/i.test(m.relation)) || members[0];
    const sp = members.filter((m) => /wife|husband|spouse/i.test(m.relation));
    const sb = members.filter((m) => /brother|sister|sibling/i.test(m.relation));
    const ch = members.filter((m) => /son|daughter|child|nephew|niece/i.test(m.relation));
    const ot = members.filter(
      (m) =>
        m.id !== s?.id &&
        !p.some((x) => x.id === m.id) &&
        !sp.some((x) => x.id === m.id) &&
        !sb.some((x) => x.id === m.id) &&
        !ch.some((x) => x.id === m.id)
    );
    return { parents: p, selfNode: s, spouses: sp, siblings: sb, children: ch, others: ot };
  }, [members]);

  useLayoutEffect(() => {
    const computeEdges = () => {
      const stage = stageRef.current;
      if (!stage) return;

      const getCenter = (id: string) => {
        const el = nodeRefs.current[id];
        if (!el) return null;
        let x = 0;
        let y = 0;
        let cur: HTMLElement | null = el;
        while (cur && cur !== stage) {
          x += cur.offsetLeft;
          y += cur.offsetTop;
          cur = cur.offsetParent as HTMLElement | null;
        }
        return {
          cx: x + el.offsetWidth / 2,
          top: y,
          bottom: y + el.offsetHeight,
          left: x,
          right: x + el.offsetWidth,
          cy: y + el.offsetHeight / 2,
        };
      };

      const nextEdges: EdgePath[] = [];

      const gen2FromParents = [selfNode, ...siblings].filter(Boolean) as FamilyMember[];
      if (parents.length > 0 && gen2FromParents.length > 0) {
        if (parents.length >= 2) {
          const p1 = getCenter(parents[0].id);
          const p2 = getCenter(parents[1].id);
          if (p1 && p2) {
            nextEdges.push({
              id: `couple-${parents[0].id}-${parents[1].id}`,
              d: `M ${p1.right} ${p1.cy} L ${p2.left} ${p2.cy}`,
              active: selectedId === parents[0].id || selectedId === parents[1].id,
              dashed: true,
            });
          }
        }

        for (const p of parents) {
          const pBox = getCenter(p.id);
          if (!pBox) continue;
          for (const child of gen2FromParents) {
            const cBox = getCenter(child.id);
            if (!cBox) continue;
            const midY = (pBox.bottom + cBox.top) / 2;
            nextEdges.push({
              id: `${p.id}->${child.id}`,
              d: `M ${pBox.cx} ${pBox.bottom} C ${pBox.cx} ${midY}, ${cBox.cx} ${midY}, ${cBox.cx} ${cBox.top}`,
              active: selectedId === p.id || selectedId === child.id,
            });
          }
        }
      }

      if (selfNode && spouses.length > 0) {
        const sBox = getCenter(selfNode.id);
        for (const sp of spouses) {
          const spBox = getCenter(sp.id);
          if (sBox && spBox) {
            const leftBox = sBox.cx < spBox.cx ? sBox : spBox;
            const rightBox = sBox.cx < spBox.cx ? spBox : sBox;
            nextEdges.push({
              id: `spouse-${selfNode.id}-${sp.id}`,
              d: `M ${leftBox.right} ${leftBox.cy} L ${rightBox.left} ${rightBox.cy}`,
              active: selectedId === selfNode.id || selectedId === sp.id,
              dashed: true,
            });
          }
        }
      }

      const gen3 = [...children, ...others];
      if (gen3.length > 0) {
        for (const ch of gen3) {
          const cBox = getCenter(ch.id);
          if (!cBox) continue;
          const parentSource = (ch.parentId && members.find((m) => m.id === ch.parentId)) || selfNode;
          if (!parentSource) continue;
          const pBox = getCenter(parentSource.id);
          if (!pBox) continue;
          const midY = (pBox.bottom + cBox.top) / 2;
          nextEdges.push({
            id: `${parentSource.id}->${ch.id}`,
            d: `M ${pBox.cx} ${pBox.bottom} C ${pBox.cx} ${midY}, ${cBox.cx} ${midY}, ${cBox.cx} ${cBox.top}`,
            active: selectedId === parentSource.id || selectedId === ch.id,
          });
        }
      }

      setEdges(nextEdges);
    };

    computeEdges();
    const ro = new ResizeObserver(() => computeEdges());
    if (stageRef.current) ro.observe(stageRef.current);
    return () => ro.disconnect();
  }, [parents, selfNode, spouses, siblings, children, others, selectedId]);

  const handleZoom = (delta: number) => {
    setScale((s) => Number(Math.min(1.8, Math.max(0.55, s + delta)).toFixed(2)));
  };

  const handleReset = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  const TreeNode = ({ member, highlight = false }: { member: FamilyMember; highlight?: boolean }) => {
    const isSelected = selectedId === member.id;
    return (
      <motion.button
        ref={(el) => {
          nodeRefs.current[member.id] = el;
        }}
        whileHover={{ y: -2 }}
        whileTap={FAMILYHUB_MOTION.pressTap}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedId(member.id);
        }}
        className={`relative flex flex-col items-center px-3.5 py-2.5 rounded-2xl border transition-all cursor-pointer min-w-[118px] ${
          highlight || isSelected
            ? 'bg-[#0F5132] dark:bg-emerald-600/30 border-[#2ECC71] text-white shadow-lg shadow-emerald-900/25'
            : 'bg-white dark:bg-[#0F1629] border-slate-200 dark:border-white/10 text-slate-900 dark:text-slate-100 emerald-card-shadow'
        }`}
      >
        <div className="-mt-6 mb-1.5 bg-white dark:bg-[#05070E] rounded-full p-0.5 shadow-sm">
          <PortraitAvatar memberKey={member.key} photoUrl={member.photoUrl} size={38} ringColor={member.ringColor} />
        </div>
        <span className="font-display text-xs font-bold leading-tight whitespace-nowrap">{member.name}</span>
        <span
          className={`text-[10px] mt-0.5 whitespace-nowrap ${
            highlight || isSelected ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {member.relation} · {calculateAge(member.birthday)}y
        </span>
      </motion.button>
    );
  };

  return (
    <div className="relative">
      <div
        onWheel={(e) => {
          if (e.ctrlKey || Math.abs(e.deltaY) > 0) {
            e.preventDefault();
            handleZoom(e.deltaY < 0 ? 0.1 : -0.1);
          }
        }}
        className="relative h-[460px] rounded-[24px] bg-white dark:bg-[#090D18] border border-slate-200 dark:border-white/10 overflow-hidden emerald-card-shadow select-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(100,116,139,0.22) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        {/* Top-left hint + zoom percentage */}
        <div className="absolute left-3.5 top-3.5 z-20 px-2.5 py-1 rounded-full bg-white/90 dark:bg-[#0F1629]/90 border border-slate-200 dark:border-white/10 text-[10px] font-semibold text-slate-500 dark:text-slate-300 backdrop-blur-sm">
          Drag to pan · {Math.round(scale * 100)}%
        </div>

        {/* Pan & Zoom Stage */}
        <motion.div
          drag
          dragMomentum={false}
          onDragEnd={(_e, info) => setPan((p) => ({ x: p.x + info.offset.x, y: p.y + info.offset.y }))}
          animate={{ scale, x: pan.x, y: pan.y }}
          transition={FAMILYHUB_MOTION.tactileSpring}
          className="w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing origin-center"
        >
          <div ref={stageRef} className="relative flex flex-col items-center justify-center gap-12 px-8 py-10">
            {/* Dynamic SVG Connectors inside the exact same coordinate space */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
              {edges.map((edge) => (
                <motion.path
                  key={edge.id}
                  d={edge.d}
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{
                    pathLength: 1,
                    opacity: edge.active ? 1 : 0.45,
                  }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  stroke={edge.active ? '#2ECC71' : '#64748B'}
                  strokeWidth={edge.active ? 2.5 : 1.75}
                  strokeDasharray={edge.dashed ? '5 4' : undefined}
                  strokeLinecap="round"
                  fill="none"
                />
              ))}
            </svg>

            {/* Generation 1: Parents */}
            {parents.length > 0 && (
              <div className="flex items-center justify-center gap-8 relative z-10">
                {parents.map((p) => (
                  <TreeNode key={p.id} member={p} />
                ))}
              </div>
            )}

            {/* Generation 2: Self + Spouse + Siblings */}
            {(selfNode || spouses.length > 0 || siblings.length > 0) && (
              <div className="flex items-center justify-center gap-6 relative z-10">
                {selfNode && <TreeNode member={selfNode} highlight />}
                {spouses.map((sp) => (
                  <TreeNode key={sp.id} member={sp} />
                ))}
                {siblings.map((sb) => (
                  <TreeNode key={sb.id} member={sb} />
                ))}
              </div>
            )}

            {/* Generation 3: Children + Others */}
            {(children.length > 0 || others.length > 0) && (
              <div className="flex items-center justify-center gap-8 relative z-10">
                {[...children, ...others].map((c) => (
                  <TreeNode key={c.id} member={c} />
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Working Zoom Controls */}
        <div className="absolute right-3.5 bottom-3.5 flex flex-col gap-1.5 z-20">
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={() => handleZoom(0.15)}
            className="w-9 h-9 rounded-xl bg-white/95 dark:bg-[#0F1629]/95 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-200 shadow-md cursor-pointer hover:border-[#2ECC71]"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={() => handleZoom(-0.15)}
            className="w-9 h-9 rounded-xl bg-white/95 dark:bg-[#0F1629]/95 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-200 shadow-md cursor-pointer hover:border-[#2ECC71]"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={handleReset}
            className="w-9 h-9 rounded-xl bg-white/95 dark:bg-[#0F1629]/95 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-200 shadow-md cursor-pointer hover:border-[#2ECC71]"
            title="Reset / Fit"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </motion.button>
        </div>
      </div>

      {/* Profile Preview Bottom Sheet */}
      <AnimatePresence>
        {selected && (
          <motion.div
            key={selected.id}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={FAMILYHUB_MOTION.bottomSheet}
            className="mt-4 rounded-[24px] bg-white dark:bg-[#111827]/90 border border-slate-200 dark:border-white/10 p-5 emerald-card-shadow"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <PortraitAvatar memberKey={selected.key} photoUrl={selected.photoUrl} size={50} ringColor={selected.ringColor} />
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">{selected.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selected.relation} · {calculateAge(selected.birthday)}y · {selected.occupation}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#0F5132] dark:text-emerald-400" />
                    {selected.location}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/35 text-rose-600 dark:text-rose-400 text-xs font-bold">
                  {selected.bloodGroup}
                </span>
                <button
                  onClick={() => onEditMember(selected)}
                  className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                  title="Edit Member"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setSelectedId(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-3.5">
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/10 px-3 py-2">
                <div className="text-[10px] font-semibold text-[#0F5132] dark:text-emerald-400">Income</div>
                <div className="font-display tabular-nums text-sm font-bold text-[#0F5132] dark:text-emerald-300">
                  + {formatBDT(getMemberFinanceStats(selected.id, transactions).income)}
                </div>
              </div>
              <div className="rounded-xl bg-amber-50 dark:bg-amber-500/10 px-3 py-2">
                <div className="text-[10px] font-semibold text-[#B45309] dark:text-amber-400">Expense</div>
                <div className="font-display tabular-nums text-sm font-bold text-[#B45309] dark:text-amber-300">
                  - {formatBDT(getMemberFinanceStats(selected.id, transactions).expense)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-3">
              <a
                href={`tel:${selected.phone}`}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <Phone className="w-3.5 h-3.5 text-[#0F5132] dark:text-emerald-400" />
                Call Member
              </a>
              <button
                onClick={onOpenMedical}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#2ECC71] text-white text-xs font-semibold cursor-pointer shadow-sm"
              >
                <HeartPulse className="w-3.5 h-3.5" />
                Medical Vault
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
