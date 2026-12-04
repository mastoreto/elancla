# Changelog

All notable changes to this project will be documented in this file. See [commit-and-tag-version](https://github.com/absolute-version/commit-and-tag-version) for commit guidelines.

## 0.1.0 (2026-12-04)

First release: the new public website of Iglesia Bautista El Ancla and the CRM to run its content.

### Website (`apps/web`)

* New site on the "obra" design: landing (hero, doctrines, ministries, first Sunday), about us, statement of faith, visit page with FAQ, yearly calendar with `.ics`, 404 and site status screens.
* Content from the CRM through the public API: blog with series, categories and reading time; sermons with series, preachers and passages; podcasts; ministries; simple pages (privacy policy).
* Newsletter sign-up with double opt-in, one-click unsubscribe and recorded consent (Law 18.331).
* Scheduled announcements in a modal, once per visit until closed.
* Share links (Facebook, Instagram, WhatsApp, copy link) on posts, sermons and podcasts.
* Spanish, Portuguese and English; smooth section links from the nav, also from other pages.
* SEO and AEO: canonical and hreflang, Open Graph, JSON-LD, sitemap, `llms.txt` and `llms-full.txt`; only the production domain is indexable.
* Google Tag Manager on the production domain only.
* Performance and accessibility: self-hosted fonts, right-sized images, Lighthouse desktop 100 in accessibility, best practices and SEO.

### CRM (`apps/crm`) and API (`apps/api`)

* Authentication with two-factor, invitations, roles and permissions per resource, audit log.
* Editorial workflow (draft, review, publish, pause) for posts, ministries, events, sermons, podcasts, simple pages and announcements.
* Site settings, sections status (active, maintenance, out of service), people and team, visit FAQ.
* Calendar: worship schedule, yearly events, reminders.
* Sermons and podcasts from YouTube links, with platform data refresh.
* Newsletter: subscribers, rich-text issues with selected posts, preview, test send, send and resume.
* Announcements with validity window and priority, edited in the church's time zone.
* Media uploads to S3-compatible storage with public and private buckets.

### Operations

* PostgreSQL with Row Level Security on every table and separate migration and runtime roles.
* CI on the `develop → main` PR (quality, database, tests, e2e, version), Husky hooks on every commit and push.
* Migrations from GitHub Actions on push to `develop` (staging) and `main` (production).
* Daily database backup encrypted with `age`, restore script and monthly restore reminder.
* Security headers (CSP, HSTS, COOP) and runbooks for provisioning and secret rotation.
