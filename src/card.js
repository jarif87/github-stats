import { TrophyList } from "./trophy_list.js";
export class Card {
    titles;
    ranks;
    maxColumn;
    maxRow;
    panelSize;
    marginWidth;
    marginHeight;
    noBackground;
    noFrame;
    width = 0;
    height = 0;
    constructor(titles, ranks, maxColumn, maxRow, panelSize, marginWidth, marginHeight, noBackground, noFrame) {
        this.titles = titles;
        this.ranks = ranks;
        this.maxColumn = maxColumn;
        this.maxRow = maxRow;
        this.panelSize = panelSize;
        this.marginWidth = marginWidth;
        this.marginHeight = marginHeight;
        this.noBackground = noBackground;
        this.noFrame = noFrame;
        this.width = panelSize * this.maxColumn +
            this.marginWidth * (this.maxColumn - 1);
    }
    render(userInfo, theme) {
        const trophyList = new TrophyList(userInfo);
        trophyList.filterByHidden();
        if (this.titles.length != 0) {
            const includeTitles = this.titles.filter((title) => !title.startsWith("-"));
            if (includeTitles.length > 0) {
                trophyList.filterByTitles(includeTitles);
            }
            trophyList.filterByExclusionTitles(this.titles);
        }
        if (this.ranks.length != 0) {
            trophyList.filterByRanks(this.ranks);
        }
        trophyList.sortByRank();
        if (this.maxColumn == -1) {
            this.maxColumn = trophyList.length;
            this.width = this.panelSize * this.maxColumn +
                this.marginWidth * (this.maxColumn - 1);
        }
        const row = this.getRow(trophyList);
        this.height = this.getHeight(row);
        return `
    <svg
      width="${this.width}"
      height="${this.height}"
      viewBox="0 0 ${this.width} ${this.height}"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      ${this.renderTrophy(trophyList, theme)}
    </svg>`;
    }
    getRow(trophyList) {
        let row = Math.floor((trophyList.length - 1) / this.maxColumn) + 1;
        if (row > this.maxRow) {
            row = this.maxRow;
        }
        return row;
    }
    getHeight(row) {
        // Calculate the height of the card from turns
        return this.panelSize * row + this.marginHeight * (row - 1);
    }
    renderTrophy(trophyList, theme) {
        return trophyList.getArray.reduce((sum, trophy, i) => {
            const currentColumn = i % this.maxColumn;
            const currentRow = Math.floor(i / this.maxColumn);
            const x = this.panelSize * currentColumn +
                this.marginWidth * currentColumn;
            const y = this.panelSize * currentRow + this.marginHeight * currentRow;
            return sum +
                trophy.render(theme, x, y, this.panelSize, this.noBackground, this.noFrame);
        }, "");
    }
}
