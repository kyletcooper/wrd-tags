/*!
 * Copyright (c) Web Results Direct. All rights reserved.
 */

import log from "../../util/log";

type ConsentState = "granted" | "denied";

type ConsentKey =
	| "advertising"
	| "analytics"
	| "personalization"
	| "functionality";

type ConsentDefinition = {
	gtag: string[];
	required: boolean;
	default: ConsentState;
	label: string;
	description: string;
};

type ConsentPreferences = Record<ConsentKey, ConsentState>;

function gtag(...args: any[]) {
	window.dataLayer = window.dataLayer || [];
	window.dataLayer.push(args);
}

function toGtag(
	preferences: Partial<ConsentPreferences>
): Record<string, ConsentState> {
	const compatible: Record<string, ConsentState> = {};

	for (const [type, state] of Object.entries(preferences)) {
		const def = getDefinition(type as ConsentKey);

		for (const level of def.gtag) {
			compatible[level] = state;
		}
	}

	return compatible;
}

function getDefinitions(): Record<ConsentKey, ConsentDefinition> {
	return {
		advertising: {
			gtag: ["ad_storage", "ad_user_data", "ad_personalization"],
			default: "denied",
			required: false,
			label: "Advertsing",
			description: "Enables storage, such as cookies, related to advertising.",
		},

		analytics: {
			gtag: ["analytics_storage"],
			default: "denied",
			required: false,
			label: "Analytics",
			description:
				"Enables storage, such as cookies, related to analytics (for example, visit duration).",
		},

		personalization: {
			gtag: ["personalization_storage"],
			default: "denied",
			required: false,
			label: "Personalization",
			description:
				"Enables storage related to personalization such as video recommendations.",
		},

		functionality: {
			gtag: ["functionality_storage", "security_storage"],
			default: "granted",
			required: true,
			label: "Functionality",
			description:
				"Enables storage that supports the functionality of the website or app such as language settings.",
		},
	};
}

function getDefinition(type: ConsentKey): ConsentDefinition {
	return getDefinitions()[type];
}

function getKeys(): ConsentKey[] {
	return Object.keys(getDefinitions()) as ConsentKey[];
}

function getLocalStorageKey(): string {
	return "wrd_consent";
}

function getPreferences(): ConsentPreferences {
	const storage = localStorage.getItem(getLocalStorageKey()) || "{}";
	const selected: Partial<ConsentPreferences> = JSON.parse(storage);

	return getKeys().reduce((object, type) => {
		const def = getDefinition(type);
		const status: ConsentState = def.required
			? "granted"
			: selected[type] || def.default;

		return {
			...object,
			[type]: status,
		};
	}, {}) as ConsentPreferences;
}

function getPreference(type: ConsentKey): ConsentState {
	return getPreferences()[type];
}

function getDefaultStates(): ConsentPreferences {
	return getKeys().reduce(
		(defaults, type) => ({
			...defaults,
			[type]: getDefinition(type).default,
		}),
		{}
	) as ConsentPreferences;
}

function setConsent(type: ConsentKey, state: ConsentState) {
	const def = getDefinition(type);

	if (def.required) {
		state = "granted";
	}

	const newPreferences = { ...getPreferences(), [type]: state };

	localStorage.setItem(getLocalStorageKey(), JSON.stringify(newPreferences));

	// Only sent partial objects for updates.
	gtag("consent", "update", toGtag({ [type]: state }));

	dispatchUpdate(type, state);
}

function grant(id: ConsentKey): void {
	setConsent(id, "granted");
}

function deny(id: ConsentKey): void {
	setConsent(id, "denied");
}

function all(state: ConsentState): void {
	const newPreferences = getKeys().reduce(
		(preferences, type) => ({
			...preferences,
			[type]: state,
		}),
		{}
	) as ConsentPreferences;

	localStorage.setItem(getLocalStorageKey(), JSON.stringify(newPreferences));

	// Send full object.
	gtag("consent", "update", toGtag(newPreferences));

	dispatch("consent_all");
	log("Consent", "All");

	getKeys().forEach((type) => dispatchUpdate(type, state));
}

function init(): void {
	gtag("consent", "default", toGtag(getDefaultStates()));

	dispatch("consent_default");
	log("Consent", "Defaults");

	if (localStorage.getItem(getLocalStorageKey()) !== null) {
		gtag("consent", "update", toGtag(getPreferences()));

		window.WRD.initialized = true;

		dispatch("consent_initialize");
		log("Consent", "Initialized");

		getKeys().forEach((type) => dispatchUpdate(type, getPreference(type)));
	}
}

function dispatch(name: string, target?: ConsentKey): void {
	const event = new CustomEvent(name, {
		bubbles: true,
		detail: {
			target,
			preferences: getPreferences(),
		},
	});

	window.dispatchEvent(event);

	window.dataLayer.push({ event: name });
}

function dispatchUpdate(type: ConsentKey, state: ConsentState) {
	dispatch(`consent_${state}_${type}`, type);

	log("Consent", `${state} ${type}.`);
}

declare global {
	interface Window {
		WRD: any;
		dataLayer: any[];
	}
}

window.WRD = window.WRD || {};
window.WRD.consent = {
	initialized: false,
	definitions: getDefinitions,
	definition: getDefinition,
	preferences: getPreferences,
	preference: getPreference,
	update: setConsent,
	grant,
	all,
	deny,
	init,
};

window.WRD.consent.init();
