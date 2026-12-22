import { useEffect, useRef, useState } from 'react';
import type { SetURLSearchParams } from 'react-router-dom';
import { charCount, SEARCH_QUERY_MAX, SEARCH_QUERY_MIN } from '../lib/api/limits';
import { useLatestRef } from './useLatestRef';

const SEARCH_DEBOUNCE_MS = 300;

export function useSearchInput(searchQuery: string, setSearchParams: SetURLSearchParams) {
    const [searchInput, setSearchInput] = useState(searchQuery);
    const trimmedSearch = searchInput.trim();
    const queryFromInputRef = useRef(searchQuery);
    const searchQueryRef = useLatestRef(searchQuery);

    useEffect(() => {
        const length = charCount(trimmedSearch);
        if (length > SEARCH_QUERY_MAX) return;
        const timer = setTimeout(() => {
            const nextQuery = length >= SEARCH_QUERY_MIN ? trimmedSearch : '';
            if (nextQuery !== searchQueryRef.current) {
                queryFromInputRef.current = nextQuery;
                setSearchParams(previous => withQuery(previous, nextQuery));
            }
        }, SEARCH_DEBOUNCE_MS);
        return () => clearTimeout(timer);
    }, [trimmedSearch, setSearchParams, searchQueryRef]);

    useEffect(() => {
        if (searchQuery === queryFromInputRef.current) return;
        queryFromInputRef.current = searchQuery;
        setSearchInput(searchQuery);
    }, [searchQuery]);

    const clearSearch = () => {
        setSearchInput('');
        setSearchParams(previous => withQuery(previous, ''));
    };

    return { searchInput, setSearchInput, clearSearch };
}

function withQuery(params: URLSearchParams, query: string): URLSearchParams {
    const next = new URLSearchParams(params);
    if (query) {
        next.set('q', query);
    } else {
        next.delete('q');
    }
    next.delete('page');
    return next;
}
