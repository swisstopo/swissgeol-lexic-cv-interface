import type { NextApiRequest, NextApiResponse } from 'next';

/**
 * Reads the Analytics ID at request time so each deployment can configure
 * it without rebuilding. The consent hook disables Analytics for a null ID.
 * The response is never cached.
 */
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const gaId = process.env.GOOGLE_ANALYTICS_ID || null;
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ gaId });
}

