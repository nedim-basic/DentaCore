
import prisma from "../config/prisma.js";

const getAll = async (aktivna) => {
    return prisma.proizvodjaci.findMany({
        where: aktivna === undefined
            ? {}
            : { Aktivna: aktivna },
        orderBy: {
            Naziv: "asc",
        },
    });
};

const getById = async (id) => {
    return prisma.proizvodjaci.findUnique({
        where: {
            ProizvodjacID: Number(id),
        },
    });
};

const create = async (data) => {
    return prisma.proizvodjaci.create({
        data: {
            Naziv: data.Naziv.trim(),
            WebStranica: data.WebStranica?.trim() || null,
            Aktivna: data.Aktivna ?? true,
        },
    });
};

const update = async (id, data) => {
    return prisma.proizvodjaci.update({
        where: {
            ProizvodjacID: Number(id),
        },
        data: {
            ...(data.Naziv !== undefined && {
                Naziv: data.Naziv.trim(),
            }),
            ...(data.WebStranica !== undefined && {
                WebStranica: data.WebStranica?.trim() || null,
            }),
            ...(data.Aktivna !== undefined && {
                Aktivna: data.Aktivna,
            }),
        },
    });
};

const deactivate = async (id) => {
    return prisma.proizvodjaci.update({
        where: {
            ProizvodjacID: Number(id),
        },
        data: {
            Aktivna: false,
        },
    });
};

export default {
    getAll,
    getById,
    create,
    update,
    deactivate,
};
