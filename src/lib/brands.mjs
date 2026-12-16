export const connectOrigin = 'https://gastronom-connect.com';

const jobsUrl = new URL(process.env.PUBLIC_JOBS_SITE_URL?.trim() || 'https://gastronom-jobs.com');
if (
  jobsUrl.protocol !== 'https:' || jobsUrl.username || jobsUrl.password ||
  jobsUrl.pathname !== '/' || jobsUrl.search || jobsUrl.hash || jobsUrl.origin === connectOrigin
) {
  throw new Error('PUBLIC_JOBS_SITE_URL must be a separate HTTPS origin, without a path or credentials.');
}

export const jobsOrigin = jobsUrl.origin;
export const connectPort = 4321;
export const jobsPort = 4323;
