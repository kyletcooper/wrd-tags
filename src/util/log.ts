export default function log(
	scope: string,
	message: string,
	color: string = "#0048FF"
) {
	console.log(
		`%c ${scope} %c ${message}`,
		`background: ${color}; color: #FFF`,
		"font-weight: bold;"
	);
}
