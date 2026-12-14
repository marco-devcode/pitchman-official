"use client";

import * as React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ChevronLeft, User, Star, Handshake, ArrowRightLeft } from "lucide-react";
import { cn, displayPlayerName } from "@/lib/utils";
import { getPositionCoordinates, getPositionAcronym } from "@/lib/lineup-mapping";
import {
  type Player,
  type MatchLineup,
  type MatchEventType,
  type GoalType,
  GOAL_TYPES,
  ROLE_CATEGORY_LABELS,
  type RoleCategory,
  getPrimaryRole,
  getRoleCategory,
} from "@/lib/types";

interface LiveMatchEventWorkflowProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventType: MatchEventType;
  team: "home" | "away";
  isOurTeam: boolean;
  lineup: MatchLineup | null;
  allPlayers: Player[];
  onComplete: (data: {
    playerId?: string;
    playerName?: string;
    goalType?: GoalType;
    assistPlayerId?: string;
    assistPlayerName?: string;
    subOutPlayerId?: string;
    subOutPlayerName?: string;
  }) => void;
  opponentName?: string;
}

type Step = "player" | "goal_type" | "assist" | "sub_in";

const CATEGORY_ORDER: RoleCategory[] = ["POR", "DIF", "CEN", "ATT"];

const GOAL_TYPE_LABELS: Record<GoalType, string> = {
  azione: "Azione",
  rigore: "Rigore",
  punizione: "Punizione",
  calcio_angolo: "Calcio d'angolo",
};

function sortByDisplayName(list: Player[]): Player[] {
  return [...list].sort((a, b) =>
    displayPlayerName(a).localeCompare(displayPlayerName(b), "it", { sensitivity: "base" })
  );
}

export function LiveMatchEventWorkflow({
  open,
  onOpenChange,
  eventType,
  isOurTeam,
  lineup,
  allPlayers,
  onComplete,
  opponentName,
}: LiveMatchEventWorkflowProps) {
  const [step, setStep] = React.useState<Step>("player");
  const [selectedPlayerId, setSelectedPlayerId] = React.useState<string | undefined>();
  const [selectedGoalType, setSelectedGoalType] = React.useState<GoalType>("azione");
  const [selectedAssistId, setSelectedAssistId] = React.useState<string | undefined>();
  const [selectedSubOutId, setSelectedSubOutId] = React.useState<string | undefined>();
  const [customPlayerName, setCustomPlayerName] = React.useState("");
  const [customAssistName, setCustomAssistName] = React.useState("");
  const [customSubOutName, setCustomSubOutName] = React.useState("");

  React.useEffect(() => {
    if (open) {
      setStep("player");
      setSelectedPlayerId(undefined);
      setSelectedGoalType("azione");
      setSelectedAssistId(undefined);
      setSelectedSubOutId(undefined);
      setCustomPlayerName("");
      setCustomAssistName("");
      setCustomSubOutName("");
    }
  }, [open]);

  const starterIds = React.useMemo(
    () => (lineup?.starters ?? []).map((s) => (typeof s === "string" ? s : s.playerId)),
    [lineup]
  );

  const subIds = React.useMemo(
    () => (lineup?.substitutes ?? []).map((s) => (typeof s === "string" ? s : s.playerId)),
    [lineup]
  );

  const handlePlayerSelect = (playerId: string) => {
    const player = allPlayers.find((p) => p.id === playerId);
    if (step === "player") {
      if (eventType === "substitution") {
        setSelectedSubOutId(playerId);
        if (isOurTeam) setStep("sub_in");
      } else {
        setSelectedPlayerId(playerId);
        if (eventType === "goal" && isOurTeam) {
          setStep("goal_type");
        } else {
          onComplete({ playerId, playerName: player ? displayPlayerName(player) : "" });
          onOpenChange(false);
        }
      }
    } else if (step === "sub_in") {
      const subOutPlayer = allPlayers.find((p) => p.id === selectedSubOutId);
      onComplete({
        playerId,
        playerName: player ? displayPlayerName(player) : "",
        subOutPlayerId: selectedSubOutId,
        subOutPlayerName: subOutPlayer ? displayPlayerName(subOutPlayer) : "",
      });
      onOpenChange(false);
    } else if (step === "assist") {
      setSelectedAssistId(playerId);
      const mainPlayer = allPlayers.find((p) => p.id === selectedPlayerId);
      onComplete({
        playerId: selectedPlayerId,
        playerName: mainPlayer
          ? displayPlayerName(mainPlayer)
          : customPlayerName.trim() || opponentName || "Avversario",
        goalType: selectedGoalType,
        assistPlayerId: playerId === "none" ? undefined : playerId,
        assistPlayerName: playerId === "none" ? undefined : player ? displayPlayerName(player) : "",
      });
      onOpenChange(false);
    }
  };

  const handleGoalTypePick = (goalType: GoalType) => {
    setSelectedGoalType(goalType);
    if (goalType === "rigore") {
      const mainPlayer = allPlayers.find((p) => p.id === selectedPlayerId);
      onComplete({
        playerId: selectedPlayerId,
        playerName: mainPlayer
          ? displayPlayerName(mainPlayer)
          : customPlayerName.trim() || opponentName || "Avversario",
        goalType,
      });
      onOpenChange(false);
      return;
    }
    setStep("assist");
  };

  const renderSubInPicker = () => {
    const benchPlayers = sortByDisplayName(
      subIds
        .map((id) => allPlayers.find((p) => p.id === id))
        .filter((p): p is Player => Boolean(p))
    );
    const otherPlayers = sortByDisplayName(
      allPlayers.filter(
        (p) => !starterIds.includes(p.id) && !subIds.includes(p.id) && p.id !== selectedSubOutId
      )
    );

    if (benchPlayers.length === 0 && otherPlayers.length === 0) {
      return renderPlayerList(false, true);
    }

    return (
      <ScrollArea className="h-[380px] pr-2">
        <div className="space-y-4">
          {benchPlayers.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground pl-1">
                Panchina ({benchPlayers.length})
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {benchPlayers.map((player) => (
                  <Button
                    key={player.id}
                    variant="outline"
                    onClick={() => handlePlayerSelect(player.id)}
                    className="h-12 justify-start px-3 rounded-xl border-primary/40 dark:border-brand-green/40 bg-card dark:bg-white/[0.04] hover:border-primary dark:hover:border-brand-green text-foreground dark:text-white font-bold"
                  >
                    <User className="mr-1.5 h-3.5 w-3.5 text-primary dark:text-brand-green shrink-0" />
                    <span className="truncate text-xs uppercase">{displayPlayerName(player)}</span>
                  </Button>
                ))}
              </div>
            </div>
          )}

          {otherPlayers.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground pl-1">
                Altri in rosa ({otherPlayers.length})
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {otherPlayers.map((player) => (
                  <Button
                    key={player.id}
                    variant="outline"
                    onClick={() => handlePlayerSelect(player.id)}
                    className="h-11 justify-start px-3 rounded-xl border-border dark:border-white/10 bg-muted/40 dark:bg-white/[0.02] text-foreground dark:text-white font-bold"
                  >
                    <span className="truncate text-xs uppercase">{displayPlayerName(player)}</span>
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
    );
  };

  const renderPitch = (isAssist = false) => {
    if (!lineup || !lineup.formation) return renderPlayerList(isAssist, false);

    return (
      <div className="space-y-3">
        {isAssist && (
          <Button
            variant="outline"
            className="w-full h-11 rounded-xl border-dashed border-2 font-black uppercase tracking-widest text-xs border-border dark:border-white/20 text-foreground dark:text-white hover:bg-muted dark:hover:bg-white/5"
            onClick={() => handlePlayerSelect("none")}
          >
            Nessun Assist
          </Button>
        )}

        <div className="relative aspect-[3/4] w-full max-w-[300px] mx-auto rounded-2xl bg-neutral-900 border border-white/10 overflow-hidden shadow-xl p-3">
          <div className="absolute inset-3 border border-white/10 pointer-events-none rounded-sm">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/3 h-11 border-b border-x border-white/10" />
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1/3 h-11 border-t border-x border-white/10" />
            <div className="absolute top-1/2 left-0 right-0 h-px bg-white/10 -translate-y-1/2" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 border border-white/10 rounded-full" />
          </div>

          <div className="relative w-full h-full">
            {starterIds.map((pid, idx) => {
              const coords = getPositionCoordinates(lineup.formation!, idx);
              const acronym = getPositionAcronym(lineup.formation!, idx);
              const player = allPlayers.find((p) => p.id === pid);
              const isSelected = isAssist
                ? selectedAssistId === pid
                : selectedSubOutId === pid;

              return (
                <button
                  key={idx}
                  type="button"
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 w-14"
                  style={{ top: `${coords.top}%`, left: `${coords.left}%` }}
                  onClick={() => pid && handlePlayerSelect(pid)}
                >
                  <div
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all",
                      pid
                        ? isSelected
                          ? "border-primary dark:border-brand-green bg-primary dark:bg-brand-green text-primary-foreground scale-110"
                          : "bg-neutral-800 border-neutral-600 text-white hover:border-brand-green"
                        : "bg-neutral-900 border-neutral-800 border-dashed"
                    )}
                  >
                    {pid ? <span className="text-[8px] font-black">{acronym}</span> : null}
                  </div>
                  <span className="text-[8px] font-black text-white/85 uppercase truncate w-full text-center">
                    {player ? displayPlayerName(player) : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {subIds.length > 0 && (
          <div className="bg-muted/40 dark:bg-white/[0.03] border border-border dark:border-white/10 rounded-xl p-2.5">
            <p className="text-[9px] font-black uppercase text-muted-foreground mb-1.5 tracking-widest">
              Panchina
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {subIds.map((pid) => {
                const player = allPlayers.find((p) => p.id === pid);
                if (!player) return null;
                const isSelected = isAssist
                  ? selectedAssistId === pid
                  : selectedSubOutId === pid;
                return (
                  <Button
                    key={pid}
                    variant="outline"
                    size="sm"
                    className={cn(
                      "h-8 text-[9px] font-bold uppercase justify-start px-2 rounded-lg border-border dark:border-white/10",
                      isSelected &&
                        "border-primary dark:border-brand-green bg-primary/10 dark:bg-brand-green/15"
                    )}
                    onClick={() => handlePlayerSelect(pid)}
                  >
                    <User className="mr-1 h-3 w-3 opacity-60 shrink-0" />
                    <span className="truncate">{displayPlayerName(player)}</span>
                  </Button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderPlayerList = (isAssist = false, isSubIn = false) => {
    return (
      <div className="space-y-3">
        {isAssist && (
          <Button
            variant="outline"
            className="w-full h-11 rounded-xl border-dashed border-2 font-black uppercase tracking-widest text-xs border-border dark:border-white/20 text-foreground dark:text-white hover:bg-muted dark:hover:bg-white/5"
            onClick={() => handlePlayerSelect("none")}
          >
            Nessun Assist
          </Button>
        )}
        <ScrollArea className="h-[380px] pr-2">
          <div className="space-y-4">
            {CATEGORY_ORDER.map((category) => {
              const playersInCategory = sortByDisplayName(
                allPlayers.filter((p) => getRoleCategory(getPrimaryRole(p)) === category)
              );
              if (playersInCategory.length === 0) return null;
              return (
                <div key={category} className="space-y-1.5">
                  <h4 className="text-[10px] font-black uppercase text-muted-foreground tracking-widest pl-1">
                    {ROLE_CATEGORY_LABELS[category]}
                  </h4>
                  <div className="grid grid-cols-1 gap-1.5">
                    {playersInCategory.map((player) => {
                      const isSelected = isAssist
                        ? selectedAssistId === player.id
                        : isSubIn
                          ? selectedPlayerId === player.id
                          : selectedSubOutId === player.id;
                      return (
                        <Button
                          key={player.id}
                          variant="outline"
                          className={cn(
                            "h-11 justify-start px-3.5 rounded-xl border-border dark:border-white/10 bg-card dark:bg-white/[0.04] hover:bg-muted dark:hover:bg-white/10 text-foreground dark:text-white font-bold transition-all",
                            isSelected &&
                              "border-primary dark:border-brand-green bg-primary/10 dark:bg-brand-green/15"
                          )}
                          onClick={() => handlePlayerSelect(player.id)}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="uppercase text-xs">
                              {displayPlayerName(player)}
                            </span>
                            {isSelected && (
                              <Star className="h-4 w-4 text-primary dark:text-brand-green fill-current" />
                            )}
                          </div>
                        </Button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </div>
    );
  };

  const getTitle = () => {
    switch (step) {
      case "player":
        if (eventType === "substitution") return "Chi esce?";
        if (eventType === "goal") return "Chi ha segnato?";
        return "Seleziona giocatore";
      case "sub_in":
        return "Chi entra?";
      case "goal_type":
        return "Tipo di Gol";
      case "assist":
        return "Chi ha fatto l'assist?";
      default:
        return "Dettagli Evento";
    }
  };

  const opponentLabel = opponentName || "Avversario";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-md bg-background dark:bg-black border border-primary/40 dark:border-brand-green/40 text-foreground dark:text-white p-5 rounded-3xl shadow-2xl">
        <DialogHeader className="mb-3">
          <div className="flex items-center justify-between gap-2">
            {step !== "player" ? (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-foreground dark:hover:text-white"
                onClick={() => {
                  if (step === "sub_in") setStep("player");
                  else if (step === "assist") setStep("goal_type");
                  else if (step === "goal_type") setStep("player");
                }}
                aria-label="Indietro"
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
            ) : (
              <div className="w-8" />
            )}
            <DialogTitle className="text-base font-black uppercase tracking-wider text-center flex-1">
              {getTitle()}
            </DialogTitle>
            <div className="w-8" />
          </div>
        </DialogHeader>

        {step === "player" &&
          (isOurTeam ? (
            starterIds.length > 0 ? renderPitch(false) : renderPlayerList(false, false)
          ) : (
            <div className="space-y-3 py-2">
              <Button
                type="button"
                className="w-full h-12 bg-primary dark:bg-brand-green text-primary-foreground font-black uppercase tracking-wider rounded-xl"
                onClick={() => {
                  if (eventType === "substitution") {
                    setStep("sub_in");
                  } else if (eventType === "goal") {
                    setSelectedPlayerId(undefined);
                    setStep("goal_type");
                  } else {
                    onComplete({ playerName: customPlayerName.trim() || opponentLabel });
                    onOpenChange(false);
                  }
                }}
              >
                {eventType === "goal"
                  ? "Continua al tipo gol"
                  : eventType === "substitution"
                    ? "Continua al subentrato"
                    : `Salva per ${opponentLabel}`}
              </Button>

              <div className="relative">
                <input
                  className="w-full h-12 bg-muted/40 dark:bg-white/5 border border-border dark:border-white/10 rounded-xl px-4 pr-10 text-sm font-bold uppercase text-foreground dark:text-white placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary dark:focus:border-brand-green"
                  placeholder={`Nome opzionale (${opponentLabel})`}
                  value={eventType === "substitution" ? customSubOutName : customPlayerName}
                  onChange={(e) =>
                    eventType === "substitution"
                      ? setCustomSubOutName(e.target.value)
                      : setCustomPlayerName(e.target.value)
                  }
                />
                <User className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              </div>
            </div>
          ))}

        {step === "goal_type" && (
          <div className="grid grid-cols-2 gap-2.5 py-2">
            {GOAL_TYPES.map((type) => (
              <Button
                key={type}
                type="button"
                variant="outline"
                onClick={() => handleGoalTypePick(type)}
                className="h-14 rounded-2xl border-primary/40 dark:border-brand-green/40 bg-card dark:bg-white/[0.04] hover:border-primary dark:hover:border-brand-green hover:bg-primary/10 dark:hover:bg-brand-green/15 text-foreground dark:text-white font-black uppercase text-xs tracking-wider"
              >
                {GOAL_TYPE_LABELS[type]}
              </Button>
            ))}
          </div>
        )}

        {step === "assist" &&
          (isOurTeam ? (
            starterIds.length > 0 ? renderPitch(true) : renderPlayerList(true, false)
          ) : (
            <div className="space-y-3 py-2">
              <Button
                variant="outline"
                className="w-full h-11 rounded-xl border-dashed border-2 font-black uppercase tracking-widest text-xs border-border dark:border-white/20"
                onClick={() => handlePlayerSelect("none")}
              >
                Nessun Assist
              </Button>

              <div className="relative">
                <input
                  className="w-full h-12 bg-muted/40 dark:bg-white/5 border border-border dark:border-white/10 rounded-xl px-4 pr-10 text-sm font-bold uppercase text-foreground dark:text-white placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary dark:focus:border-brand-green"
                  placeholder={`Assistman (${opponentLabel})`}
                  value={customAssistName}
                  onChange={(e) => setCustomAssistName(e.target.value)}
                />
                <Handshake className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              </div>

              <Button
                type="button"
                className="w-full h-12 bg-primary dark:bg-brand-green text-primary-foreground font-black uppercase tracking-wider rounded-xl"
                onClick={() => {
                  const mainPlayer = allPlayers.find((p) => p.id === selectedPlayerId);
                  onComplete({
                    playerId: selectedPlayerId,
                    playerName: mainPlayer
                      ? displayPlayerName(mainPlayer)
                      : customPlayerName.trim() || opponentLabel,
                    goalType: selectedGoalType,
                    assistPlayerName: customAssistName.trim() || opponentLabel,
                  });
                  onOpenChange(false);
                }}
              >
                Salva Evento
              </Button>
            </div>
          ))}

        {step === "sub_in" &&
          (isOurTeam ? (
            renderSubInPicker()
          ) : (
            <div className="space-y-3 py-2">
              <div className="relative">
                <input
                  className="w-full h-12 bg-muted/40 dark:bg-white/5 border border-border dark:border-white/10 rounded-xl px-4 pr-10 text-sm font-bold uppercase text-foreground dark:text-white placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary dark:focus:border-brand-green"
                  placeholder={`Chi entra (${opponentLabel})`}
                  value={customPlayerName}
                  onChange={(e) => setCustomPlayerName(e.target.value)}
                />
                <ArrowRightLeft className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              </div>

              <Button
                type="button"
                className="w-full h-12 bg-primary dark:bg-brand-green text-primary-foreground font-black uppercase tracking-wider rounded-xl"
                onClick={() => {
                  onComplete({
                    playerName: customPlayerName.trim() || opponentLabel,
                    subOutPlayerName: customSubOutName.trim() || opponentLabel,
                  });
                  onOpenChange(false);
                }}
              >
                Salva Sostituzione
              </Button>
            </div>
          ))}
      </DialogContent>
    </Dialog>
  );
}
