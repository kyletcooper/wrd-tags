/*!
 * Copyright (c) Web Results Direct. All rights reserved.
 */

import log from "../../util/log";

type Param = ReturnType<typeof params>[number];

function params() {
	return [
		"utm_id",
		"utm_source",
		"utm_medium",
		"utm_campaign",
		"utm_source_platform",
		"utm_term",
		"utm_content",
		"gclid",
		"fbclid",
		"msclkid",
	] as const;
}

function store(param: Param): void {
	const url = new URL(window.location.href);

	const value = url.searchParams.get(param);

	if (value) {
		log("gclidder", `Storing ${param} parameter: ${value}`);

		localStorage.setItem(param, value);

		window.WRD.gclidder.dispatchEvent(
			new CustomEvent("store", { detail: { param, value } })
		);
	}
}

function get(param: Param): string | null {
	return localStorage.getItem(param);
}

function fill(param: Param) {
	const selector = `input[name="${param}"]`;
	const inputs = [...document.querySelectorAll(selector)];

	for (const input of inputs) {
		if (!(input instanceof HTMLInputElement)) {
			continue;
		}

		const value = get(param);

		if (!value) {
			continue;
		}

		input.value = value;

		window.WRD.gclidder.dispatchEvent(
			new CustomEvent("fill", { detail: { param, value, input } })
		);
	}
}

function init() {
	for (const param of params()) {
		store(param);
		fill(param);
	}

	window.WRD.gclidder.initialized = true;
	window.WRD.gclidder.dispatchEvent(new Event("init"));
}

function ready() {
	return new Promise<void>((resolve) => {
		if (window.WRD.gclidder.initialized) {
			return resolve();
		}

		window.WRD.gclidder.addEventListener("init", () => {
			return resolve();
		});
	});
}

window.WRD = window.WRD || {};
window.WRD.gclidder = Object.assign(new EventTarget(), {
	initialized: false,
	params,
	store,
	get,
	fill,
	init,
	ready,
});

window.WRD.gclidder.init();
