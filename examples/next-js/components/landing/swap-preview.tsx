import { useEffect, useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { previewSwap } from '@/lib/swap-preview';

export function SwapPreview({ example }: { example: 'jupiter-swap' | 'titan-swap' }) {
    const [quote, setQuote] = useState<Awaited<ReturnType<typeof previewSwap>>>();
    const [pending, startTransition] = useTransition();

    useEffect(() => {
        if (!quote) return;
        const timer = setTimeout(() => setQuote(undefined), 20000);
        return () => clearTimeout(timer);
    }, [quote]);

    function refresh() {
        setQuote(undefined);
        startTransition(async () => {
            try {
                setQuote(await previewSwap(example));
            } catch {
                setQuote(null);
            }
        });
    }

    return (
        <div className="mt-4 space-y-2 text-sm text-gray-600">
            <Button type="button" variant="outline" size="sm" onClick={refresh} disabled={pending}>
                {pending ? 'Getting estimate…' : 'Preview 0.01 SOL on Bitpont'}
            </Button>
            <div aria-live="polite">
                {quote === null && 'Estimate unavailable. Try again later.'}
                {quote && (
                    <>
                        <p>
                            Est. {quote.estimate} USDC · Min. {quote.minimum} USDC at {quote.slippage}% slippage.
                        </p>
                        <p>Independent estimate. The demo gets its own quote at execution.</p>
                        <a
                            className="underline"
                            href="https://www.bitpont.com/swap/sol/usdc/#swap-workspace"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Review a new quote and fees on Bitpont ↗
                        </a>
                    </>
                )}
            </div>
        </div>
    );
}
