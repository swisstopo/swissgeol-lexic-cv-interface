import Select from 'react-select';

interface Props<T> {
  kind: 'term' | 'collection';
  options: T[];
  value: T | null;
  onChange: (value: T | null) => void;
  loading: boolean;
  disabled: boolean;
}

/**
 * Searchable dropdown shared by the term and collection filters in Explore Concepts.
 * Renders the supplied options and reports selection changes to the page.
 */
export default function VocabularyTermOrCollectionSelect<T extends { uri: string; label: string }>({
  kind, options, value, onChange, loading, disabled,
}: Props<T>) {
  return (
    <Select<T>
      inputId={`concept-${kind}`}
      instanceId={`concept-${kind}`}
      aria-label={kind === 'term' ? 'Term' : 'Collection'}
      options={options}
      value={value}
      onChange={onChange}
      getOptionLabel={option => option.label}
      getOptionValue={option => option.uri}
      placeholder={`Search and select a ${kind}...`}
      isSearchable
      isClearable
      isLoading={loading}
      isDisabled={disabled}
      noOptionsMessage={() => kind === 'term' ? 'No concepts found.' : 'No collections found.'}
      components={{ IndicatorSeparator: null }}
      styles={{
        control: (provided, state) => ({
          ...provided, minHeight: 40, borderRadius: 4, backgroundColor: 'white',
          borderColor: state.isFocused ? '#337083' : '#ACB4BD',
          boxShadow: state.isFocused ? '0 0 0 1px #337083' : 'none',
          '&:hover': { borderColor: '#337083' },
        }),
        singleValue: provided => ({ ...provided, color: '#1C2834' }),
        placeholder: provided => ({ ...provided, color: '#828E9A' }),
        option: (provided, state) => ({
          ...provided, minHeight: 36, padding: '8px 12px', borderRadius: 4,
          color: state.isFocused || state.isSelected ? '#2F4356' : '#337083',
          backgroundColor: state.isFocused || state.isSelected ? '#D6E2E6' : 'white',
          ':active': { backgroundColor: '#D6E2E6' },
        }),
        menu: provided => ({
          ...provided, borderRadius: 8, border: '1px solid #ACB4BD', backgroundColor: '#FFFFFF',
          boxShadow: '4px 4px 2px 0px rgba(0, 0, 0, 0.12)', marginTop: 10, zIndex: 10, overflow: 'hidden',
        }),
        menuList: provided => ({ ...provided, maxHeight: 240, borderRadius: 8, padding: 12 }),
      }}
    />
  );
}
