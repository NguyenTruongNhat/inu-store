import { useSearchParams } from "react-router";

// Keeps list filters and the current page in the URL.
export function useListParams() {
  const [params, setParams] = useSearchParams();
  const requestedPage = Number(params.get("page"));
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;

  function getFilter(key) {
    return params.get(key) ?? "";
  }

  function setFilter(key, value) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        next.delete("page");
        return next;
      },
      { replace: true },
    );
  }

  function setPage(nextPage, options) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      next.set("page", nextPage);
      return next;
    }, options);
  }

  return { page, getFilter, setFilter, setPage };
}
