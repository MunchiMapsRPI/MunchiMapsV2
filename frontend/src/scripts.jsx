import Fuse from 'fuse.js';

function toMinutes(timeStr) {
	if (!timeStr) return 0;
	const [hours, minutes] = timeStr.split(":").map(Number);
	return hours * 60 + minutes;
}

export function isBuildingOpen(openingTimes, now = new Date()) {
	if (!openingTimes) return true;

	const dayIndex = now.getDay();
	const todayRanges = [openingTimes[dayIndex], openingTimes[dayIndex + 7]];
	const currentMinutes = now.getHours() * 60 + now.getMinutes();

	return todayRanges.some((range) => {
		if (!range?.[0] || !range?.[1]) return false;
		const openMinutes = toMinutes(range[0]);
		const closeMinutes = toMinutes(range[1]);
		if (!Number.isFinite(openMinutes) || !Number.isFinite(closeMinutes)) return false;
		return closeMinutes <= openMinutes
			? currentMinutes >= openMinutes || currentMinutes < closeMinutes
			: currentMinutes >= openMinutes && currentMinutes < closeMinutes;
	});
}

export function getBuildingMatches(buildings, query) {
	if (!query.trim()) return [];

	const fuse = new Fuse(buildings, {
		threshold: 0.4,
		ignoreLocation: true,
	});

	return fuse.search(query).map((result) => result.item);
}

function toRadians(degrees) {
	return (degrees * Math.PI) / 180;
}

export function distanceMeters([latitude1, longitude1], [latitude2, longitude2]) {
	const earthRadiusMeters = 6371000;
	const latitudeDelta = toRadians(latitude2 - latitude1);
	const longitudeDelta = toRadians(longitude2 - longitude1);
	const haversine =
		Math.sin(latitudeDelta / 2) ** 2 +
		Math.cos(toRadians(latitude1)) *
		Math.cos(toRadians(latitude2)) *
		Math.sin(longitudeDelta / 2) ** 2;

	return 2 * earthRadiusMeters * Math.asin(Math.sqrt(haversine));
}

export function formatDistance(meters) {
	const feet = meters * 3.28084;
	if (feet < 1000) return `${Math.round(feet)} ft`;
	return `${(meters / 1609.344).toFixed(1)} mi`;
}

export function getNearestOpenMachines(userLocation, machines, count = 3) {
	if (!userLocation || !machines) return [];
	const now = new Date();

	return machines
		.filter((machine) => machine.position && isBuildingOpen(machine.openingTimes, now))
		.map((machine) => ({
			...machine,
			distance: distanceMeters(userLocation, machine.position),
		}))
		.sort((first, second) => first.distance - second.distance)
		.slice(0, count);
}
