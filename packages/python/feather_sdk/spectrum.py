"""Server-side, product-neutral personalization. No storage, text, identity or actions."""
from collections.abc import Mapping, Sequence
from dataclasses import dataclass


@dataclass(frozen=True)
class Surface:
    """The only projection a renderer needs. The person's branch stays on the server."""
    leading: tuple[str, ...]
    more: tuple[str, ...]


class Spectrum:
    """Templates order optional affordances only. Hosts own auth, consent and workflow."""

    def __init__(self, layouts: Mapping[str, Sequence[str]], *, threshold: int = 2):
        if type(threshold) is not int or not 2 <= threshold <= 10:
            raise ValueError("Choose a repeat threshold between two and ten")
        self._layouts = {name: tuple(dict.fromkeys(keys)) for name, keys in layouts.items()}
        self._keys = frozenset(k for keys in self._layouts.values() for k in keys)
        self._threshold = threshold

    def learn(self, branch: Mapping[str, int], key: str, *, allowed: bool) -> dict[str, int]:
        """Return a new bounded branch. Repetition beats a single accidental selection."""
        if allowed is not True:
            return {}
        scores = {k: min(self._threshold + 1, n) for k, n in branch.items()
                  if k in self._keys and type(n) is int and n > 0}
        if key in self._keys:
            scores[key] = min(self._threshold + 1, scores.pop(key, 0) + 1)
        return scores

    def interests(self, branch: Mapping[str, int], *, allowed: bool) -> tuple[str, ...]:
        if allowed is not True:
            return ()
        # Within equal counts, prefer the latest interaction without needing timestamps.
        ranked = [k for k in reversed(list(branch)) if k in self._keys and type(branch[k]) is int
                  and branch[k] >= self._threshold]
        return tuple(sorted(ranked, key=branch.__getitem__, reverse=True))

    def project(self, branch: Mapping[str, int], available: Sequence[str], *, allowed: bool,
                template: str = "", chosen: Sequence[str] = (), limit: int = 3) -> Surface:
        """Use only host-allowed optional slots. Never create, remove or invoke a control."""
        base = tuple(dict.fromkeys(available))
        learned = self.interests(branch, allowed=allowed)
        starter = self._layouts.get(template, ()) if learned else ()
        order = tuple(dict.fromkeys(k for k in (*chosen, *learned, *starter, *base) if k in base))
        count = min(len(base), max(0, limit))
        return Surface(order[:count], order[count:])


@dataclass(frozen=True)
class Task:
    """Reviewed service inventory. Each option must exist in the design system."""
    service: str
    goal: str
    surface: str
    needs: tuple[str, ...]
    required: tuple[str, ...] = ()


def analyze(tasks: Sequence[Task], masters: Mapping[str, str]) -> dict[str, tuple[str, ...]]:
    """Derive starting layouts from service goals. Reject unknown or protected slots.

    Each goal contributes its ordered optional needs to a reusable starter. Repeated
    needs across services lead, then their position in each workflow breaks ties.
    Required steps remain the host's responsibility, outside personalization.
    """
    scores: dict[str, dict[str, int]] = {}
    for task in tasks:
        if not all((task.service, task.goal, task.surface, task.needs)):
            raise ValueError("Every task needs a service, goal, starting layout and optional features")
        if set(task.needs).intersection(task.required):
            raise ValueError("Required steps cannot be personalized")
        counts = scores.setdefault(task.surface, {})
        for feature in dict.fromkeys(task.needs):
            if not masters.get(feature):
                raise ValueError("Missing component master for " + feature)
            counts[feature] = counts.get(feature, 0) + 1
    return {name: tuple(sorted(counts, key=counts.__getitem__, reverse=True)) for name, counts in scores.items()}
