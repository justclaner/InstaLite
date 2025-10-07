export const updateAgoTime = (date, setAgoTime) => {
    if (typeof date != "object") {
        return;
    }

    const millisecondsAgo = new Date() - date;
    const secondsAgo = millisecondsAgo / 1000;
    const minutesAgo = secondsAgo / 60;
    const hoursAgo = minutesAgo / 60;
    const daysAgo = hoursAgo / 24;
    const weeksAgo = daysAgo / 7;
    const monthsAgo = daysAgo / 30.5; //good enough of an estimate
    const yearsAgo = daysAgo / 365.25; //good enough of an estimate

    if (yearsAgo >= 1) {
        setAgoTime(parseAgoTime("year", yearsAgo));
    } else if (monthsAgo >= 1) {
        setAgoTime(parseAgoTime("month", monthsAgo));
    } else if (weeksAgo >= 1) {
        setAgoTime(parseAgoTime("week", weeksAgo));
    } else if (daysAgo >= 1) {
        setAgoTime(parseAgoTime("day", daysAgo));
    } else if (hoursAgo >= 1) {
        setAgoTime(parseAgoTime("hour", hoursAgo));
    } else if (minutesAgo >= 1) {
        setAgoTime(parseAgoTime("minute", minutesAgo));
    } else if (secondsAgo >= 1) {
        setAgoTime(parseAgoTime("second", secondsAgo));
    } else {
        setAgoTime("Just Now");
    }
};

const parseAgoTime = (timeUnit, agoTime) => {
    let roundedTime = Math.floor(agoTime);
    let string = `${roundedTime} ${timeUnit}`;
    if (roundedTime > 1) {
        string += "s";
    }
    string += " ago";
    return string;
};