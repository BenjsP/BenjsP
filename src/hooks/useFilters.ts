import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import type { Filters, Relationship } from "../lib/types";
import { EMPTY_FILTERS } from "../lib/types";

const REL_VALUES: Relationship[] = ["friend", "acquaintance", "met_once"];

/**
 * URL-synced filter state. Both PhoneBookView and GraphView use this hook,
 * so toggling between views preserves the user's current filter.
 *
 * Query-string shape:
 *   ?q=search&job=prof&loc=NYC&inst=MIT&tags=ml,hci&rel=friend,acquaintance
 */
export function useFilters(): {
  filters: Filters;
  setFilters: (patch: Partial<Filters>) => void;
  clearFilters: () => void;
} {
  const [params, setParams] = useSearchParams();

  const filters: Filters = useMemo(() => {
    const rawTags = params.get("tags");
    const rawRel = params.get("rel");
    const rels: Relationship[] = rawRel
      ? (rawRel
          .split(",")
          .map((s) => s.trim())
          .filter((s): s is Relationship =>
            REL_VALUES.includes(s as Relationship),
          ))
      : [];

    return {
      search: params.get("q") ?? "",
      job: params.get("job") ?? "",
      location: params.get("loc") ?? "",
      institution: params.get("inst") ?? "",
      jobTags: rawTags
        ? rawTags.split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      relationships: rels,
    };
  }, [params]);

  const setFilters = useCallback(
    (patch: Partial<Filters>) => {
      const next = { ...filters, ...patch };
      const sp = new URLSearchParams(params);

      const setOrDel = (key: string, val: string) => {
        if (val) sp.set(key, val);
        else sp.delete(key);
      };

      setOrDel("q", next.search);
      setOrDel("job", next.job);
      setOrDel("loc", next.location);
      setOrDel("inst", next.institution);
      setOrDel("tags", next.jobTags.join(","));
      setOrDel("rel", next.relationships.join(","));

      setParams(sp, { replace: true });
    },
    [filters, params, setParams],
  );

  const clearFilters = useCallback(() => {
    const sp = new URLSearchParams(params);
    ["q", "job", "loc", "inst", "tags", "rel"].forEach((k) => sp.delete(k));
    setParams(sp, { replace: true });
  }, [params, setParams]);

  return { filters, setFilters, clearFilters };
}

export { EMPTY_FILTERS };
