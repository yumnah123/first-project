"use client";
import { useState, useEffect, useRef } from "react";

export interface AddressResult {
  display_name: string;
  lat: string;
  lon: string;
  place_id: string;
  address?: {
    house_number?: string;
    road?: string;
    neighbourhood?: string;
    suburb?: string;
    city?: string;
    town?: string;
    village?: string;
    postcode?: string;
    country?: string;
    county?: string;
    state?: string;
  };
  class?: string;
  type?: string;
  extratags?: Record<string, string>;
}

export interface UseAddressAutocompleteReturn {
  suggestions: AddressResult[];
  loading: boolean;
  selectedAddress: AddressResult | null;
  searchAddress: (query: string) => void;
  selectAddress: (address: AddressResult) => void;
  clearSuggestions: () => void;
}

// Helper function to detect UK postal codes
const isUKPostalCode = (query: string): boolean => {
  // UK postal code regex pattern (supports formats like: SW1A 1AA, B33 8TH, M1 1AA, etc.)
  const ukPostcodeRegex =
    /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;
  return ukPostcodeRegex.test(query.trim());
};

export function useAddressAutocomplete(): UseAddressAutocompleteReturn {
  const [suggestions, setSuggestions] = useState<AddressResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<AddressResult | null>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const searchAddress = async (query: string) => {
    if (!query) {
      setSuggestions([]);
      return;
    }

    setLoading(true);

    try {
      const endpoint = isUKPostalCode(query)
        ? `https://nominatim.openstreetmap.org/search?postalcode=${encodeURIComponent(
            query
          )}&countrycodes=gb&format=json&addressdetails=1`
        : `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
            query
          )}&format=json&addressdetails=1&countrycodes=gb`;

      const response = await fetch(endpoint, {
        headers: {
          "Accept-Language": "en", // ensures results in English
        },
      });
      const data = await response.json();

      const formattedResults: AddressResult[] = data.map((result: any) => {
        const formatted =
          result.display_name ||
          [
            result.address?.house_number,
            result.address?.road,
            result.address?.neighbourhood,
            result.address?.suburb,
            result.address?.city ||
              result.address?.town ||
              result.address?.village,
            result.address?.postcode,
            result.address?.country,
          ]
            .filter(Boolean)
            .join(", ");

        return {
          ...result,
          display_name: formatted,
        };
      });

      setSuggestions(formattedResults);
    } catch (error) {
      console.error("Error fetching address suggestions:", error);
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  };

  const debouncedSearch = (query: string) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      searchAddress(query);
    }, 400); // debounce delay
  };

  const selectAddress = (address: AddressResult) => {
    setSelectedAddress(address);
    setSuggestions([]);
  };

  const clearSuggestions = () => {
    setSuggestions([]);
  };

  return {
    suggestions,
    loading,
    selectedAddress,
    searchAddress: debouncedSearch,
    selectAddress,
    clearSuggestions,
  };
}
