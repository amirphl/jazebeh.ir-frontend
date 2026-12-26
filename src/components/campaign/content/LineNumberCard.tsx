import React from 'react';
import { Phone } from 'lucide-react';
import Card from '../../ui/Card';
import FormField from '../../ui/FormField';

interface LineNumberCardProps {
  value: string;
  options: Array<{ value: string; label: string; priceFactor?: number }>;
  isLoading: boolean;
  error: string | null;
  onChange: (value: string) => void;
  title: string;
  label: string;
  placeholder: string;
  helpText: string;
  priceFactorLabel?: string;
  loadingText: string;
  emptyText: string;
  unavailableText: string;
}

const LineNumberCard: React.FC<LineNumberCardProps> = ({
  value,
  options,
  isLoading,
  error,
  onChange,
  title,
  label,
  placeholder,
  helpText,
  priceFactorLabel,
  loadingText,
  emptyText,
  unavailableText,
}) => {
  const selected = options.find(opt => opt.value === value);
  const unavailable = Boolean(value && !selected && !isLoading && !error);
  return (
    <Card>
      <div className='space-y-4'>
        <h3 className='text-lg font-medium text-gray-900 flex items-center gap-1'>
          <Phone className='h-5 w-5 text-primary-600' />
          {title}
        </h3>

        {error ? (
          <div role='alert' className='text-red-600 text-sm'>
            {error}
          </div>
        ) : (
          <FormField
            id='lineNumber'
            label={isLoading ? loadingText : label || title}
            type='select'
            options={options}
            value={unavailable ? '' : value}
            onChange={onChange}
            disabled={isLoading || options.length === 0}
            required
            placeholder={placeholder}
          />
        )}

        {unavailable && (
          <div role='alert' className='text-red-600 text-sm'>
            {unavailableText}: {value}
          </div>
        )}
        {!isLoading && !error && options.length === 0 && (
          <div role='status' className='text-gray-600 text-sm'>
            {emptyText}
          </div>
        )}

        {priceFactorLabel && selected?.priceFactor !== undefined && (
          <div className='text-sm text-gray-700'>
            {priceFactorLabel}:{' '}
            <span className='font-medium'>{selected.priceFactor}</span>
          </div>
        )}

        <div className='text-sm text-gray-500'>{helpText}</div>
      </div>
    </Card>
  );
};

export default LineNumberCard;
