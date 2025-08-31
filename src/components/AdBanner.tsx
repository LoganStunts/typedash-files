
'use client';

import { useEffect } from 'react';
import { Card } from './ui/card';

// This is necessary because the adsbygoogle script is loaded externally
// and is not part of the standard window object in TypeScript.
declare global {
  interface Window {
    adsbygoogle: {
      push: (arg: object) => void;
    }[];
  }
}

interface AdBannerProps {
  'data-ad-client': string;
  'data-ad-slot': string; // Make sure to replace this with your actual ad slot ID
  'data-ad-format'?: string;
  'data-full-width-responsive'?: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * A reusable component to display a Google AdSense banner.
 * It ensures that the ad script is pushed only when the component mounts on the client.
 */
const AdBanner: React.FC<AdBannerProps> = (props) => {
    useEffect(() => {
        try {
            // The adsbygoogle array is initialized by the script in layout.tsx.
            // We push an empty object to it to request an ad for the unit defined by <ins>.
            (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch (err) {
            console.error("AdSense execution error: ", err);
        }
    }, []);

    // The <ins> tag is the ad unit placeholder defined by Google AdSense.
    return (
      <Card className="flex justify-center items-center w-full min-h-[100px] bg-muted/30 overflow-hidden my-4">
        <div className={props.className} style={{ overflow: 'hidden', width: '100%', ...props.style }}>
            <ins
                className="adsbygoogle"
                style={{ display: 'block' }}
                data-ad-client={props['data-ad-client']}
                data-ad-slot={props['data-ad-slot']}
                data-ad-format={props['data-ad-format'] || 'auto'}
                data-full-width-responsive={props['data-full-width-responsive'] || 'true'}
            ></ins>
        </div>
      </Card>
    );
};

export default AdBanner;
