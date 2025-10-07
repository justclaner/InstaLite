import bcrypt from "bcrypt";

const emailRegex = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/g;
const dateRegex = /\d{4}\-\d{2}\-\d{2}/g;
const sqlRegex = /[A-Za-z0-9 \.\?!@,_#:\-\/]/g;

//filters a string to protect against SQL injection attacks
export const isValidString = (str) => {
    return str.match(sqlRegex).join("").length == str.length;
}

export const filterString = (str) => {
    return str.match(sqlRegex).join("");
}

export const isValidEmail = (str) => {
    return str.match(emailRegex).join("").length == str.length;
}

export const isValidDate = (date) => {
    if (date.length != 10) {
        return false;
    }
    if (date.match(dateRegex).join("").length != date.length) {
        return false;
    }
    const year = parseFloat(date.substring(0, 4));
    const month = parseFloat(date.substring(5, 7));
    const day = parseFloat(date.substring(8, 10));
    const currentDate = new Date();

    if (year < currentDate.getFullYear - 100 || year > currentDate.getFullYear) {
        return false;
    }
    if (month < 1 || month > 12 || (year == currentDate.getFullYear && month > (currentDate.getMonth + 1))) {
        return false;
    }
    if (day < 1 || day > 31) {
        return false;
    }
    if (month == 2) {
        if (year % 4 == 0 && (year % 100 != 0) || year % 400 == 0) {
            return day <= 29;
        }
        return day <= 28;
    }

    if (month < 8) {
        if (month % 2 == 0) {
            return day <= 30;
        }
        return day <= 31;
    }

    if (month % 2 == 0) {
        return day <= 31;
    }

    return day <= 30;
}

export const hashPassword = async (password, saltRounds) => {
    return await bcrypt.hash(password, saltRounds);
}

export const isCorrectPassword = async (password, hashedPassword) => {
    // console.log(password, hashedPassword);
    return await bcrypt.compare(password, hashedPassword);
}